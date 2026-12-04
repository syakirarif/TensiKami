import type { Metadata } from "next";
import { AdminUserTable } from "@/components/admin/admin-user-table";
import { requireAdmin } from "@/lib/auth-guards";
import { listUsers } from "@/lib/data/admin";

export const metadata: Metadata = { title: "Admin · TensiKami" };

// PRD §6 Admin, §13 US11. Not in the bottom nav: admins open it from Pengaturan.
export default async function AdminPage() {
  const { client, actorId } = await requireAdmin();
  const users = await listUsers(client);
  return (
    <>
      <h1 className="text-h1 font-bold">Admin</h1>
      <AdminUserTable users={users} actorId={actorId} />
    </>
  );
}
