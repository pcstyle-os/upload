export { default } from "@/app/view/[key]/not-found";

const title = "collection not found";
const description = "this link points to a collection that expired or never existed.";
export const metadata = {
  title: `${title} · upload.pcstyle.dev`, description,
  robots: { index: false, follow: false },
  openGraph: { title, description, siteName: "upload.pcstyle.dev" },
  twitter: { card: "summary", title, description },
};
