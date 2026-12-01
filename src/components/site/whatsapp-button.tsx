import { MessageCircle } from "lucide-react";
import { whatsappLink } from "@/config/site";

export function WhatsAppButton() {
  return (
    <a
      href={whatsappLink("Hi Autrix, I'd like to know more about smart home automation.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Autrix on WhatsApp"
      className="group fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-[#25D366] p-3.5 text-white shadow-lg shadow-black/25 transition hover:pr-5"
    >
      <MessageCircle className="size-6" />
      <span className="hidden text-sm font-medium group-hover:inline">Chat on WhatsApp</span>
    </a>
  );
}
