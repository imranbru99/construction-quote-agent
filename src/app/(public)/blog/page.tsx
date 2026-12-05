import type { Metadata } from "next";
import Link from "next/link";
import { longDate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Field notes",
  description: "Notes on walkthrough pricing, labor hours, and material allowances.",
};

export default async function BlogPage() {
  const posts = await prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" } });
  return (
    <article className="wrap section stack">
      <div>
        <p className="kicker">Field notes</p>
        <h1>How to price what you just walked.</h1>
      </div>
      <div className="stack">
        {posts.map((post) => (
          <article key={post.id} className="card stack">
            <p className="fine">{post.publishedAt ? longDate(post.publishedAt) : "Draft"} · {post.authorName}</p>
            <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
            <p>{post.excerpt}</p>
            <Link className="btn btn-small" href={`/blog/${post.slug}`}>Read note</Link>
          </article>
        ))}
        {posts.length === 0 ? <p>No notes are published yet.</p> : null}
      </div>
    </article>
  );
}
