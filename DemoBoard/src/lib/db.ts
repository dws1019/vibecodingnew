import "server-only";
import { neon } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL 환경변수가 없습니다. DemoBoard/.env 파일을 확인하세요.");
}

/** Neon PostgreSQL 쿼리 함수 (sql`SELECT ...` 형태로 사용) */
export const sql = neon(process.env.DATABASE_URL);

export type Post = {
  id: number;
  title: string;
  content: string;
  authorId: string;
  views: number;
  createdAt: Date;
  updatedAt: Date;
};

export type PostListItem = Omit<Post, "content" | "updatedAt"> & { commentCount: number };

export type Comment = {
  id: number;
  postId: number;
  authorId: string;
  content: string;
  createdAt: Date;
};

// ---------- 사용자 ----------

export async function findUser(id: string) {
  const rows = await sql`
    SELECT id, password_hash FROM users WHERE lower(id) = lower(${id}) LIMIT 1`;
  return rows[0] as { id: string; password_hash: string } | undefined;
}

/** 새 사용자를 만든다. 같은 아이디(대소문자 무시)가 있으면 false. */
export async function createUser(id: string, passwordHash: string): Promise<boolean> {
  const rows = await sql`
    INSERT INTO users (id, password_hash) VALUES (${id}, ${passwordHash})
    ON CONFLICT DO NOTHING
    RETURNING id`;
  return rows.length > 0;
}

// ---------- 세션 ----------

export async function insertSession(token: string, userId: string, expiresAt: Date) {
  await sql`DELETE FROM sessions WHERE expires_at < now()`;
  await sql`INSERT INTO sessions (token, user_id, expires_at) VALUES (${token}, ${userId}, ${expiresAt})`;
}

export async function findSessionUser(token: string): Promise<string | null> {
  const rows = await sql`
    SELECT user_id FROM sessions WHERE token = ${token} AND expires_at > now() LIMIT 1`;
  return (rows[0]?.user_id as string | undefined) ?? null;
}

export async function removeSession(token: string) {
  await sql`DELETE FROM sessions WHERE token = ${token}`;
}

// ---------- 글 ----------

export async function listPosts(q: string, page: number, pageSize: number) {
  const pattern = `%${q.replace(/[\\%_]/g, (m) => "\\" + m)}%`;
  const [countRows, rows] = await Promise.all([
    sql`
      SELECT count(*)::int AS total FROM posts
      WHERE ${q} = '' OR title ILIKE ${pattern} OR content ILIKE ${pattern} OR author_id ILIKE ${pattern}`,
    sql`
      SELECT p.id, p.title, p.author_id, p.views, p.created_at,
             (SELECT count(*)::int FROM comments c WHERE c.post_id = p.id) AS comment_count
      FROM posts p
      WHERE ${q} = '' OR p.title ILIKE ${pattern} OR p.content ILIKE ${pattern} OR p.author_id ILIKE ${pattern}
      ORDER BY p.id DESC
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
  ]);
  return {
    total: countRows[0].total as number,
    posts: rows.map(
      (r): PostListItem => ({
        id: r.id,
        title: r.title,
        authorId: r.author_id,
        views: r.views,
        createdAt: r.created_at,
        commentCount: r.comment_count,
      }),
    ),
  };
}

export async function getPost(id: number): Promise<Post | null> {
  if (!Number.isInteger(id)) return null;
  const rows = await sql`
    SELECT id, title, content, author_id, views, created_at, updated_at
    FROM posts WHERE id = ${id}`;
  const r = rows[0];
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    content: r.content,
    authorId: r.author_id,
    views: r.views,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function insertPost(title: string, content: string, authorId: string) {
  const rows = await sql`
    INSERT INTO posts (title, content, author_id) VALUES (${title}, ${content}, ${authorId})
    RETURNING id`;
  return rows[0].id as number;
}

/** 본인 글이면 수정하고 true, 아니면 false */
export async function updatePostRow(id: number, authorId: string, title: string, content: string) {
  const rows = await sql`
    UPDATE posts SET title = ${title}, content = ${content}, updated_at = now()
    WHERE id = ${id} AND author_id = ${authorId}
    RETURNING id`;
  return rows.length > 0;
}

/** 본인 글이면 삭제한다(댓글은 함께 삭제됨) */
export async function deletePostRow(id: number, authorId: string) {
  await sql`DELETE FROM posts WHERE id = ${id} AND author_id = ${authorId}`;
}

export async function addView(id: number) {
  await sql`UPDATE posts SET views = views + 1 WHERE id = ${id}`;
}

// ---------- 댓글 ----------

export async function listComments(postId: number): Promise<Comment[]> {
  const rows = await sql`
    SELECT id, post_id, author_id, content, created_at
    FROM comments WHERE post_id = ${postId} ORDER BY id`;
  return rows.map((r) => ({
    id: r.id,
    postId: r.post_id,
    authorId: r.author_id,
    content: r.content,
    createdAt: r.created_at,
  }));
}

/** 글이 있으면 댓글을 추가하고 true */
export async function insertComment(postId: number, authorId: string, content: string) {
  const rows = await sql`
    INSERT INTO comments (post_id, author_id, content)
    SELECT ${postId}, ${authorId}, ${content}
    WHERE EXISTS (SELECT 1 FROM posts WHERE id = ${postId})
    RETURNING id`;
  return rows.length > 0;
}

/** 본인 댓글이면 삭제하고, 그 댓글의 글 번호를 돌려준다 */
export async function deleteCommentRow(id: number, authorId: string) {
  const rows = await sql`
    DELETE FROM comments WHERE id = ${id} AND author_id = ${authorId}
    RETURNING post_id`;
  return (rows[0]?.post_id as number | undefined) ?? null;
}
