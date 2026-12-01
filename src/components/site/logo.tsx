import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, variant = "light" }: { className?: string; variant?: "light" | "dark" }) {
  return (
    <Link href="/" aria-label="Autrix home" className={cn("inline-flex items-center", className)}>
      <Image
        src={variant === "light" ? "/images/logo-wordmark-white.png" : "/images/logo-wordmark.png"}
        alt="Autrix"
        width={377}
        height={120}
        priority
        className="h-8 w-auto"
      />
    </Link>
  );
}
