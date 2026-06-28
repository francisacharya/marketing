import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6">
      <h1 className="text-4xl font-bold">Page Not Found</h1>
      <p className="text-muted-foreground">
        The landing page you&apos;re looking for doesn&apos;t exist or is unpublished.
      </p>
      <Button asChild>
        <Link href="/">Go Home</Link>
      </Button>
    </div>
  );
}
