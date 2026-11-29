import { pageMetadata } from "@/libs/meta";

// The page is a client component, so its title comes from here.
export const generateMetadata = pageMetadata("pages.sell");

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}
