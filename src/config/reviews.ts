/**
 * Customer reviews, copied verbatim from the "Customer Reviews" section of https://autrix.in
 * (home page). Keep this in sync with the live site; don't invent or edit reviews.
 */
export type Review = {
  name: string;
  location: string;
  project: string;
  date: string;
  rating: number;
  text: string;
};

export const reviewSummary = {
  eyebrow: "Customer Reviews",
  title: "Trusted by homeowners across India.",
  average: "5.0",
  basedOn: "Based on 100+ reviews",
} as const;

export const reviews: Review[] = [
  {
    name: "Rajesh Sharma",
    location: "Delhi",
    project: "Full Home Automation",
    date: "December 2024",
    rating: 5,
    text: "Autrix transformed my home completely. The lighting automation and motorized gates work flawlessly. Their team was professional and attentive throughout the installation process. Highly recommended!",
  },
  {
    name: "Priya Mehta",
    location: "Delhi NCR",
    project: "Kitchen & Living Room Automation",
    date: "January 2025",
    rating: 5,
    text: "Professional and attentive team! They listened to all our ideas and concerns, and transformed our kitchen and living room beyond expectations. Created a functional and beautiful space. Exceptional service!",
  },
  {
    name: "Anil Gupta",
    location: "Surajmal Vihar",
    project: "Home Cinema Automation",
    date: "November 2024",
    rating: 5,
    text: "The home cinema setup by Autrix is outstanding. One tap and the lights dim, screen descends, and surround sound activates. It's like having a personal theatre. The quality of installation is top-notch.",
  },
  {
    name: "Sunita Verma",
    location: "Anand Vihar",
    project: "Security & Access Automation",
    date: "October 2024",
    rating: 5,
    text: "We got the complete security package — CCTV, sensors, and motorized gates. The peace of mind is incredible. I can monitor everything from my phone even when travelling. Excellent after-sales support too!",
  },
  {
    name: "Vikram Singh",
    location: "Karkardooma",
    project: "Climate & Curtain Automation",
    date: "September 2024",
    rating: 5,
    text: "Autrix's smart climate control and curtain automation have made such a difference in our daily comfort. The curtains open with sunrise and the AC adjusts automatically. Truly luxury living at its best.",
  },
  {
    name: "Deepak Joshi",
    location: "Delhi",
    project: "Full Home Automation",
    date: "August 2024",
    rating: 5,
    text: "From consultation to installation, the experience was seamless. They genuinely care about understanding your needs and don't oversell. The app control is intuitive and the system has been running perfectly for months.",
  },
];
