import { CustomerReviews } from "@/components/site/customer-reviews";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { WhatsAppButton } from "@/components/site/whatsapp-button";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <CustomerReviews />
      <SiteFooter />
      <WhatsAppButton />
    </>
  );
}
