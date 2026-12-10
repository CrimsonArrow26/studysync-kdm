import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, BookOpen, ArrowLeft, Loader2, PlayCircle, Clock, Lock } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/mock-data";
import { toast } from "sonner";

declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadRazorpayScript = (): Promise<boolean> => {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const CourseDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState(false);

  const { data: course, isLoading } = useQuery({
    queryKey: ["course", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const { data: isEnrolled, isLoading: enrollmentLoading } = useQuery({
    queryKey: ["enrollment-check", course?.id, user?.id],
    enabled: !!course && !!user,
    queryFn: async () => {
      // Admins have access to all courses
      if (role === "admin") return true;
      
      const { data } = await supabase
        .from("enrollments")
        .select("id, status")
        .eq("user_id", user!.id)
        .eq("course_id", course!.id)
        .maybeSingle();
      return !!data && data.status !== "removed";
    },
    staleTime: 30 * 1000, // 30 seconds
  });

  const handleEnroll = async () => {
    if (!user || !course) return;

    setPaying(true);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        toast.error("Failed to load payment gateway. Please try again.");
        setPaying(false);
        return;
      }

      // Test with manual fetch to bypass Supabase client auth
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-order`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ course_id: course.id })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        toast.error(data.error || "Failed to create order");
        setPaying(false);
        return;
      }

      const options = {
        key: data.key_id,
        amount: data.amount,
        currency: data.currency,
        name: "Course Platform",
        description: data.course_title,
        order_id: data.order_id,
        handler: async (response: any) => {
          console.log("RAZORPAY SUCCESS:", response);
          toast.success("Payment successful! Verifying and setting up access...");
          
          const paymentId = response.razorpay_payment_id;
          console.log("Payment ID:", paymentId);
          
          // Get FRESH token (old one may have expired during payment)
          const freshSession = await supabase.auth.getSession();
          const freshToken = freshSession.data.session?.access_token;
          console.log("Fresh token:", freshToken?.slice(0, 20) + "...");
          console.log("URL:", `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-payment`);
          
          if (!freshToken) {
            console.error("No fresh token available");
            toast.error("Session expired. Please log in again.");
            setPaying(false);
            return;
          }
          
          try {
            // Call verify-payment function with fresh token
            const verifyRes = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-payment`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${freshToken}`,
                'Content-Type': 'application/json',
                'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              },
              body: JSON.stringify({ 
                razorpay_payment_id: paymentId,
                course_id: course.id 
              })
            });
            
            console.log("Verify response status:", verifyRes.status);
            const verifyData = await verifyRes.json();
            console.log("Verify response data:", verifyData);
            
            if (verifyRes.ok && verifyData.success) {
              toast.success("Access granted! Redirecting to course...");
              queryClient.invalidateQueries({ queryKey: ["enrollment-check"] });
              queryClient.invalidateQueries({ queryKey: ["my-enrollments"] });
              navigate(`/courses/${course.slug}/access`);
            } else {
              toast.error(verifyData.error || "Failed to verify payment. Contact support.");
              setPaying(false);
            }
          } catch (err) {
            console.error("Verify payment error:", err);
            toast.error("Failed to verify payment. Check console for details.");
            setPaying(false);
          }
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
        prefill: {
          email: user.email,
        },
        theme: {
          color: "#2563EB",
        },
      };

      const rzp = new window.Razorpay(options);
      console.log("RAZORPAY INSTANCE CREATED");
      
      rzp.on("payment.success", () => {
        console.log("PAYMENT SUCCESS EVENT FIRED");
      });
      
      rzp.on("payment.failed", () => {
        console.log("PAYMENT FAILED EVENT FIRED");
        setPaying(false);
        navigate("/payment/failed");
      });
      
      console.log("OPENING RAZORPAY...");
      rzp.open();
      console.log("RAZORPAY OPENED");
    } catch (err) {
      console.error("Payment error:", err);
      toast.error("Something went wrong. Please try again.");
      setPaying(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="mb-4 text-2xl font-bold text-foreground">Course Not Found</h1>
          <p className="mb-6 text-muted-foreground">The course you're looking for doesn't exist.</p>
          <Link to="/"><Button>Back to Courses</Button></Link>
        </div>
      </div>
    );
  }

  const highlights: string[] = Array.isArray(course.highlights) ? course.highlights : [];
  
  // Parse curriculum from the new structure
  const curriculumData = course.curriculum as {
    modules?: Array<{
      module_number: number;
      title: string;
      duration: string;
      topics?: Array<{
        name: string;
        lessons?: Array<{ title: string; duration: string; url?: string }>;
      }>;
    }>;
  } | null;
  
  const modules = curriculumData?.modules || [];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="relative border-b bg-muted/40">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <Link to="/" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back to Courses
          </Link>
          <div className="grid gap-8 md:grid-cols-3">
            <div className="md:col-span-2">
              <span className="mb-3 inline-block rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                {course.category}
              </span>
              <h1 className="mb-4 text-3xl font-extrabold tracking-tight text-foreground md:text-4xl">
                {course.title}
              </h1>
              <p className="text-lg text-muted-foreground">{course.short_description}</p>
            </div>
            <div className="flex items-start justify-end">
              <Card className="w-full max-w-xs">
                <CardContent className="p-6">
                  <img src={course.thumbnail_url} alt={course.title} className="mb-4 aspect-video w-full rounded-md object-cover" />
                  <div className="mb-4 text-3xl font-extrabold text-foreground">
                    {role === "admin" ? "FREE" : formatPrice(course.price)}
                  </div>
                  {isEnrolled ? (
                    <Link to={`/courses/${course.slug}/access`}>
                      <Button className="w-full" size="lg"><BookOpen className="mr-2 h-4 w-4" /> Access Course</Button>
                    </Link>
                  ) : user ? (
                    role === "admin" ? (
                      <Link to={`/courses/${course.slug}/access`}>
                        <Button className="w-full" size="lg"><BookOpen className="mr-2 h-4 w-4" /> Access Course (Admin)</Button>
                      </Link>
                    ) : (
                      <Button className="w-full" size="lg" onClick={handleEnroll} disabled={paying}>
                        {paying ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</> : "Enroll Now"}
                      </Button>
                    )
                  ) : (
                    <Link to="/auth/login">
                      <Button className="w-full" size="lg">Enroll Now</Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-12">
        <div className="grid gap-12 md:grid-cols-3">
          <div className="md:col-span-2 space-y-10">
            <div>
              <h2 className="mb-4 text-xl font-bold text-foreground">About This Course</h2>
              <p className="leading-relaxed text-muted-foreground">{course.description}</p>
            </div>

            {highlights.length > 0 && (
              <div>
                <h2 className="mb-4 text-xl font-bold text-foreground">What You'll Learn</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
                      <span className="text-sm text-muted-foreground">{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {modules.length > 0 && (
              <div>
                <h2 className="mb-4 text-xl font-bold text-foreground">Course Curriculum</h2>
                <div className="space-y-4">
                  {modules.map((module) => (
                    <Card key={module.module_number}>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="font-semibold text-foreground">
                              Module {module.module_number}: {module.title}
                            </h3>
                            <p className="text-sm text-muted-foreground">{module.duration}</p>
                          </div>
                          {!isEnrolled && <Lock className="h-4 w-4 text-muted-foreground" />}
                        </div>
                        
                        {module.topics?.map((topic, topicIndex) => (
                          <div key={topicIndex} className="mb-3 last:mb-0">
                            <h4 className="text-sm font-medium text-muted-foreground mb-2">
                              {topic.name}
                            </h4>
                            <ul className="space-y-1">
                              {topic.lessons?.map((lesson, lessonIndex) => (
                                <li 
                                  key={lessonIndex} 
                                  className="flex items-center gap-2 text-sm text-muted-foreground"
                                >
                                  {isEnrolled ? (
                                    <BookOpen className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
                                  ) : (
                                    <PlayCircle className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
                                  )}
                                  <span className="flex-1">{lesson.title}</span>
                                  <span className="text-xs text-muted-foreground/70">
                                    <Clock className="h-3 w-3 inline mr-1" />
                                    {lesson.duration}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  ))}
                </div>
                
                {!isEnrolled && (
                  <p className="mt-4 text-center text-sm text-muted-foreground">
                    <Lock className="h-3 w-3 inline mr-1" />
                    Enroll now to unlock all video links and course materials
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default CourseDetail;
