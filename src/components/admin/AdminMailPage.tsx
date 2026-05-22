import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getUser } from "@/lib/auth-server";
import { isAdminUser } from "@/lib/newsletter-recipients";
import { AdminNewsletterRecipientsClient } from "./AdminNewsletterRecipientsClient";

export async function AdminMailPage() {
  const user = await getUser();

  if (!user) {
    redirect("/login");
  }

  if (!isAdminUser(user)) {
    return (
      <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center p-6">
        <Card className="max-w-md">
          <CardHeader>
            <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="size-5" />
            </div>
            <CardTitle>Acces admin requis</CardTitle>
            <CardDescription>
              Cette page existe, mais ton compte n&apos;est pas encore autorise a
              gerer les emails newsletter.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Ajoute ton email dans la variable `ADMIN_EMAILS` de `.env.local`,
              puis redemarre le serveur Next.js.
            </p>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/dashboard/newsletters">Retour aux newsletters</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <AdminNewsletterRecipientsClient />;
}
