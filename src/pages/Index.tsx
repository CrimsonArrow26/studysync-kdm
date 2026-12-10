import Navbar from "@/components/Navbar";
import CourseCard from "@/components/CourseCard";
import CourseCardSkeleton from "@/components/CourseCardSkeleton";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const { data: courses, isLoading } = useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("courses")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <section className="border-b bg-muted/40">
        <div className="container mx-auto px-4 py-16 text-center md:py-24">
          <h1 className="mb-4 text-4xl font-extrabold tracking-tight text-foreground md:text-5xl lg:text-6xl">
            Learn Skills That{" "}
            <span className="text-primary">Matter</span>
          </h1>
          <p className="mx-auto mb-8 max-w-2xl text-lg text-muted-foreground">
            High-quality courses taught by industry experts. Master in-demand skills with hands-on projects and lifetime access to course materials.
          </p>
          <Button size="lg" className="gap-2" asChild>
            <a href="#courses">
              Browse Courses <ArrowRight className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </section>

      <section id="courses" className="container mx-auto px-4 py-12">
        <h2 className="mb-8 text-2xl font-bold text-foreground">All Courses</h2>
        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <CourseCardSkeleton key={i} />
            ))}
          </div>
        ) : courses && courses.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((course: any) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        ) : (
          <p className="py-12 text-center text-muted-foreground">No courses available yet.</p>
        )}
      </section>
    </div>
  );
};

export default Index;
