import { requireAuth } from "@/lib/auth/session";
import { ProfileForm } from "@/components/dashboard/profile-form";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await requireAuth("/dashboard/profile");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Profile</h1>
        <p className="text-sm text-muted-foreground">
          Update your contact information for WhatsApp &amp; email order alerts.
        </p>
      </div>
      <ProfileForm
        email={session.email}
        initialFullName={session.profile.full_name}
        initialPhone={session.profile.phone}
        role={session.profile.role}
      />
    </div>
  );
}
