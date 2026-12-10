import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

type UploadStatus = { stage: string; progress: number; error?: string; done?: boolean };

const AdminLessons = () => {
  const queryClient = useQueryClient();
  const [courseId, setCourseId] = useState("");
  const [form, setForm] = useState({ module_title: "Module 1", title: "", youtube_video_id: "", duration_seconds: 0, position: 0 });
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus | null>(null);
  const { data: courses = [] } = useQuery({ queryKey: ["admin-courses"], queryFn: async () => { const { data, error } = await supabase.from("courses").select("id, title").order("title"); if (error) throw error; return data || []; } });
  const { data: lessons = [] } = useQuery({ queryKey: ["admin-lessons", courseId], enabled: !!courseId, queryFn: async () => { const { data, error } = await (supabase as any).from("lessons").select("*").eq("course_id", courseId).order("position"); if (error) throw error; return data || []; } });
  const addLesson = useMutation({ mutationFn: async () => { const { error } = await (supabase as any).from("lessons").insert({ ...form, course_id: courseId }); if (error) throw error; }, onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin-lessons", courseId] }); setForm({ ...form, title: "", youtube_video_id: "", position: form.position + 1 }); toast.success("Lesson added"); }, onError: (error: any) => toast.error(error.message) });
  const deleteLesson = useMutation({ mutationFn: async (id: string) => { const { error } = await (supabase as any).from("lessons").delete().eq("id", id); if (error) throw error; }, onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-lessons", courseId] }) });
  const uploadAndAddLesson = async () => {
    if (!videoFile || !courseId || !form.title) return;
    setUploading(true);
    setUploadStatus({ stage: "Preparing upload…", progress: 0 });
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Your session has expired. Please sign in again.");
      setUploadStatus({ stage: "Connecting to YouTube…", progress: 2 });
      const init = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-upload-url`, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ title: form.title, durationSeconds: form.duration_seconds, fileSize: videoFile.size, mimeType: videoFile.type || "video/mp4" }) });
      const initBody = await init.json();
      if (!init.ok) throw new Error([initBody.error, initBody.details].filter(Boolean).join(": ") || "Could not initialize YouTube upload");
      setUploadStatus({ stage: "Uploading video to YouTube…", progress: 3 });
      let offset = 0;
      let uploadedVideoId = "";
      const chunkSize = 8 * 1024 * 1024;
      while (offset < videoFile.size && !uploadedVideoId) {
        const start = offset;
        const end = Math.min(start + chunkSize, videoFile.size) - 1;
        const chunk = videoFile.slice(start, end + 1);
        const result = await new Promise<{ complete: boolean; nextByte?: number; videoId?: string }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("PUT", `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-upload-chunk`);
          xhr.setRequestHeader("Authorization", `Bearer ${session.access_token}`);
          xhr.setRequestHeader("apikey", import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY);
          xhr.setRequestHeader("Content-Type", "application/octet-stream");
          xhr.setRequestHeader("x-upload-url", initBody.uploadUrl);
          xhr.setRequestHeader("x-content-range", `bytes ${start}-${end}/${videoFile.size}`);
          xhr.upload.onprogress = (event) => {
            if (event.lengthComputable) setUploadStatus({ stage: "Uploading video to YouTube…", progress: Math.min(95, Math.round(((start + event.loaded) / videoFile.size) * 90) + 3) });
          };
          xhr.onerror = () => reject(new Error("Connection lost while uploading. Check YouTube Studio before retrying."));
          xhr.onload = () => {
            let body: any = {};
            try { body = JSON.parse(xhr.responseText || "{}"); } catch { /* use status below */ }
            if (xhr.status >= 200 && xhr.status < 300) resolve(body);
            else reject(new Error(body.error || `Upload failed (${xhr.status})`));
          };
          xhr.send(chunk);
        });
        if (result.complete && result.videoId) uploadedVideoId = result.videoId;
        else if (typeof result.nextByte === "number" && result.nextByte > start) offset = result.nextByte;
        else throw new Error("YouTube did not confirm the uploaded chunk");
      }
      if (!uploadedVideoId) throw new Error("YouTube did not return a video ID");
      setUploadStatus({ stage: "Video uploaded. Reading video details…", progress: 96 });
      const detailsUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/youtube-video-details`;
      let detailsBody: any = {};
      let detailsOk = false;
      for (let attempt = 0; attempt < 8; attempt += 1) {
        const details = await fetch(detailsUrl, { method: "POST", headers: { Authorization: `Bearer ${session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ videoId: uploadedVideoId }) });
        detailsBody = await details.json();
        detailsOk = details.ok && Boolean(detailsBody.videoId);
        if (detailsOk || details.status !== 409) break;
        setUploadStatus({ stage: "YouTube is confirming the upload…", progress: 96 });
        await new Promise((resolve) => window.setTimeout(resolve, 2500));
      }
      if (!detailsOk) throw new Error(detailsBody.details || detailsBody.error || "YouTube could not confirm the completed upload");
      const durationSeconds = detailsBody.durationSeconds || form.duration_seconds;
      setUploadStatus({ stage: "Saving lesson…", progress: 98 });
      const { error } = await (supabase as any).from("lessons").insert({ ...form, duration_seconds: durationSeconds || 0, course_id: courseId, youtube_video_id: detailsBody.videoId });
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["admin-lessons", courseId] });
      setVideoFile(null); setForm({ ...form, title: "", youtube_video_id: "", position: form.position + 1 });
      setUploadStatus({ stage: "Upload complete", progress: 100, done: true });
      toast.success("Video uploaded and lesson added");
      window.setTimeout(() => setUploadStatus(null), 5000);
    } catch (error: any) {
      setUploadStatus({ stage: "Upload failed", progress: 0, error: error.message || "An unexpected upload error occurred" });
      toast.error(error.message);
    } finally { setUploading(false); }
  };

  return <div className="min-h-screen bg-background"><Navbar /><main className="container mx-auto px-4 py-12"><div className="mb-8 flex items-center gap-4"><Button variant="ghost" size="icon" asChild><Link to="/admin"><ArrowLeft className="h-5 w-5" /></Link></Button><div><h1 className="text-3xl font-bold">Manage Lessons</h1><p className="text-muted-foreground">Add YouTube lessons to StudySync courses.</p></div></div>
    <Card className="mb-8"><CardContent className="grid gap-4 p-6 md:grid-cols-2"><div className="md:col-span-2"><Label>Course</Label><Select value={courseId} onValueChange={setCourseId}><SelectTrigger><SelectValue placeholder="Select a course" /></SelectTrigger><SelectContent>{courses.map((course: any) => <SelectItem key={course.id} value={course.id}>{course.title}</SelectItem>)}</SelectContent></Select></div><div><Label>Module</Label><Input value={form.module_title} onChange={e => setForm({ ...form, module_title: e.target.value })} /></div><div><Label>Lesson title</Label><Input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div><div className="md:col-span-2"><Label>Video file</Label><Input type="file" accept="video/*" onChange={e => setVideoFile(e.target.files?.[0] || null)} /><p className="mt-1 text-xs text-muted-foreground">The video will be uploaded to YouTube as Unlisted.</p></div><div><Label>Duration (optional fallback)</Label><Input type="number" placeholder="YouTube detects this automatically" value={form.duration_seconds || ""} onChange={e => setForm({ ...form, duration_seconds: Number(e.target.value) || 0 })} /></div><div><Label>Position</Label><Input type="number" value={form.position} onChange={e => setForm({ ...form, position: Number(e.target.value) || 0 })} /></div><div className="flex items-end md:col-span-2"><Button className="w-full" disabled={!courseId || !form.title || !videoFile || uploading} onClick={uploadAndAddLesson}><Plus className="mr-2 h-4 w-4" />{uploading ? "Uploading to YouTube..." : "Upload video and add lesson"}</Button></div></CardContent></Card>
    {!courseId ? <p className="text-muted-foreground">Select a course to view its lessons.</p> : <div className="space-y-3">{lessons.map((lesson: any) => <Card key={lesson.id}><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">{lesson.module_title} · Position {lesson.position}</p><p className="font-medium">{lesson.title}</p><p className="text-xs text-muted-foreground">YouTube ID: {lesson.youtube_video_id}</p></div><Button variant="ghost" size="icon" className="text-destructive" onClick={() => deleteLesson.mutate(lesson.id)}><Trash2 className="h-4 w-4" /></Button></CardContent></Card>)}</div>}
  </main>{uploadStatus && <div role="status" aria-live="polite" className="fixed bottom-5 right-5 z-50 w-[min(24rem,calc(100vw-2.5rem))] rounded-lg border bg-background p-4 shadow-xl"><div className="mb-2 flex items-center justify-between gap-3"><p className="font-medium">{uploadStatus.stage}</p>{uploadStatus.progress > 0 && <span className="text-sm text-muted-foreground">{uploadStatus.progress}%</span>}</div>{uploadStatus.error ? <p className="break-words text-sm text-destructive">{uploadStatus.error}</p> : <Progress value={uploadStatus.progress} className="h-2" />}{uploadStatus.done && <p className="mt-2 text-sm text-muted-foreground">Your lesson is ready to watch.</p>}</div>}</div>;
};

export default AdminLessons;
