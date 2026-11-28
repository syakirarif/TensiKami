import type { Metadata } from "next";
import {
  type ProfileRow,
  ProfileList,
} from "@/components/profiles/profile-list";
import { getAccountTimezone } from "@/lib/data/account";
import { listProfiles } from "@/lib/data/profiles";
import {
  ageOn,
  formatDecimal,
  isProfileComplete,
  todayIn,
} from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profil · TensiKami" };

export default async function ProfilPage() {
  const client = await createClient();
  const [profiles, timeZone] = await Promise.all([
    listProfiles(client),
    getAccountTimezone(client),
  ]);
  const today = todayIn(timeZone);
  const rows: ProfileRow[] = profiles.map((profile) => ({
    id: profile.id,
    nickname: profile.nickname,
    age: profile.birth_date
      ? `${ageOn(profile.birth_date, today)} tahun`
      : null,
    complete: isProfileComplete(profile),
    // The form edits strings; decimals come back with a comma (plan 5.7).
    values: {
      fullName: profile.full_name,
      nickname: profile.nickname,
      sex: profile.sex === "L" || profile.sex === "P" ? profile.sex : null,
      birthDate: profile.birth_date ?? "",
      heightCm:
        profile.height_cm === null ? "" : formatDecimal(profile.height_cm),
      weightKg:
        profile.weight_kg === null ? "" : formatDecimal(profile.weight_kg),
    },
  }));
  return (
    <>
      <h1 className="text-h1 font-bold">Profil</h1>
      <ProfileList profiles={rows} today={today} />
    </>
  );
}
