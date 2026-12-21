"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { healthNewsInputSchema, type HealthNewsInput } from "@/lib/health-news-schema";
import { createHealthNews, getManagedHealthNews, setHealthNewsStatus, updateHealthNews } from "@/app/actions/health-news";

type Item = Awaited<ReturnType<typeof getManagedHealthNews>>["items"][number];

export default function HealthNewsManager() {
  const router = useRouter();
  const [items, setItems] = React.useState<Item[]>([]);
  const [page, setPage] = React.useState(1);
  const [pages, setPages] = React.useState(1);
  const [status, setStatus] = React.useState("ALL");
  const [editing, setEditing] = React.useState<Item | null>(null);
  const [saving, setSaving] = React.useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<HealthNewsInput>({
    resolver: zodResolver(healthNewsInputSchema),
    defaultValues: { title: "", url: "" },
  });

  const refresh = React.useCallback(async () => {
    try {
      const result = await getManagedHealthNews(page, status);
      setItems(result.items);
      setPages(result.pages);
    } catch {
      toast.error("Unable to load health news");
    }
  }, [page, status]);

  React.useEffect(() => { void refresh(); }, [refresh]);

  const submit = handleSubmit(async (values) => {
    setSaving(true);
    try {
      if (editing) await updateHealthNews(editing.id, values, new Date(editing.updatedAt).toISOString());
      else await createHealthNews(values);
      toast.success(editing ? "News updated" : "News published");
      setEditing(null);
      reset({ title: "", url: "" });
      await refresh();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save news");
    } finally {
      setSaving(false);
    }
  });

  const edit = (item: Item) => {
    setEditing(item);
    reset({ title: item.title, url: item.url });
  };

  const changeStatus = async (id: string, action: "archive" | "restore") => {
    try {
      await setHealthNewsStatus(id, action);
      toast.success(action === "archive" ? "News deleted" : "News restored");
      await refresh();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update news");
    }
  };

  return <div className="mx-auto w-full max-w-6xl space-y-5 p-3 sm:p-6">
    <div><h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Manage CNERSH News</h1><p className="text-sm text-gray-500 dark:text-gray-400">Create, publish, edit, and manage official CNERSH news displayed across the homepage and sidebar.</p></div>
    <Card><CardHeader><CardTitle className="text-base">{editing ? "Edit News" : "Add News"}</CardTitle></CardHeader><CardContent>
      <form onSubmit={submit} className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
        <div><Input aria-label="News title" placeholder="News title" {...register("title")} />{errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}</div>
        <div><Input aria-label="News URL" placeholder="https://example.org/article" {...register("url")} />{errors.url && <p className="mt-1 text-xs text-red-600">{errors.url.message}</p>}</div>
        <div className="flex gap-2"><Button type="submit" disabled={saving}><Plus className="mr-1 size-4" />{saving ? "Saving…" : editing ? "Save changes" : "Publish"}</Button>{editing && <Button type="button" variant="outline" onClick={() => { setEditing(null); reset({ title: "", url: "" }); }}>Cancel</Button>}</div>
      </form>
    </CardContent></Card>
    <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle className="text-base">News library</CardTitle><select aria-label="Filter news status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="rounded-md border bg-background px-2 py-1 text-sm"><option value="ALL">All statuses</option><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option><option value="DELETED">Deleted</option></select></CardHeader><CardContent>
      <div className="space-y-3">{items.map((item) => <div key={item.id} className="flex flex-col gap-2 border-b pb-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{item.title}</p><a href={item.url} target="_blank" rel="noopener noreferrer" className="break-all text-xs text-blue-600">{item.url}</a><p className="mt-1 text-xs text-muted-foreground">Posted by {item.createdBy.name || item.createdBy.email} · {new Date(item.createdAt).toLocaleDateString()} · {item.viewCount} views · {item.clickCount} clicks · {item.status}</p></div>
        <div className="flex shrink-0 gap-2">{item.status !== "DELETED" && <Button size="sm" variant="outline" onClick={() => edit(item)}><Pencil className="mr-1 size-3" />Edit</Button>}{item.status === "ACTIVE" && <Button size="sm" variant="destructive" onClick={() => void changeStatus(item.id, "archive")}><Trash2 className="mr-1 size-3" />Delete</Button>}{(item.status === "ARCHIVED" || item.status === "DELETED") && item.archivedAt && new Date(item.archivedAt).getTime() > Date.now() - 30 * 86400000 && <Button size="sm" variant="outline" onClick={() => void changeStatus(item.id, "restore")}><RotateCcw className="mr-1 size-3" />Restore</Button>}</div>
      </div>)}{!items.length && <p className="py-8 text-center text-sm text-muted-foreground">No news items found.</p>}</div>
      <div className="mt-4 flex items-center justify-between"><Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((v) => v - 1)}>Previous</Button><span className="text-xs text-muted-foreground">Page {page} of {pages}</span><Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage((v) => v + 1)}>Next</Button></div>
    </CardContent></Card>
  </div>;
}
