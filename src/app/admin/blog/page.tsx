import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deletePostAction, savePostAction } from "@/server/content-actions";

export default async function AdminBlogPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const actor = await requirePermission("blog.manage");
  const query = await searchParams;
  const posts = await prisma.blogPost.findMany({ orderBy: { updatedAt: "desc" } });
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Blog</p>
        <h1>Field notes</h1>
      </div>
      {posts.map((post) => (
        <article key={post.id} className="card stack">
          <p className="fine">{post.published ? "Published" : "Draft"} · /blog/{post.slug}</p>
          <ActionForm action={savePostAction} className="stack">
            <input type="hidden" name="id" value={post.id} />
            <label className="field"><span>Title</span><input name="title" defaultValue={post.title} required /></label>
            <label className="field"><span>Slug</span><input name="slug" defaultValue={post.slug} /></label>
            <label className="field"><span>Author</span><input name="authorName" defaultValue={post.authorName} required /></label>
            <label className="field"><span>Excerpt</span><textarea name="excerpt" defaultValue={post.excerpt} required /></label>
            <label className="field"><span>Content</span><textarea name="content" defaultValue={post.content} required style={{ minHeight: "16rem" }} /></label>
            <label className="cluster"><input type="checkbox" name="published" defaultChecked={post.published} /> Published</label>
            <SubmitButton>Save post</SubmitButton>
          </ActionForm>
          <form action={deletePostAction}>
            <input type="hidden" name="id" value={post.id} />
            <ConfirmButton message="Delete this post?">Delete post</ConfirmButton>
          </form>
        </article>
      ))}
      <ActionForm action={savePostAction} className="card stack">
        <h2>New post</h2>
        <label className="field"><span>Title</span><input name="title" required /></label>
        <label className="field"><span>Slug</span><input name="slug" placeholder="optional" /></label>
        <label className="field"><span>Author</span><input name="authorName" defaultValue={actor.name} required /></label>
        <label className="field"><span>Excerpt</span><textarea name="excerpt" required /></label>
        <label className="field"><span>Content</span><textarea name="content" required style={{ minHeight: "12rem" }} /></label>
        <label className="cluster"><input type="checkbox" name="published" defaultChecked /> Published</label>
        <SubmitButton>Publish post</SubmitButton>
      </ActionForm>
    </div>
  );
}
