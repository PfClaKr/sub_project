import createNextIntlPlugin from "next-intl/plugin";

// Messages per language: i18n/request.ts picks the locale per request.
const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
	// The production image (docker/frontend/Dockerfile.prod) ships only the
	// traced server files, which keeps it small and light on memory.
	output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
	// Stable styled-components class names between SSR and the client
	// (avoids hydration className mismatches).
	poweredByHeader: false,
	// Photos are plain <img>, so the public /_next/image endpoint is not
	// needed: this makes it answer 404. It has had remote code execution
	// and DoS advisories that are not fixed in Next 14.
	images: { unoptimized: true },
	// The data cache (30 s lists, libs/graphql.ts revalidate) stays in memory:
	// the production container cannot write .next/cache, and one file per
	// search URL would only grow.
	experimental: { isrFlushToDisk: false },
	compiler: {
		styledComponents: true,
	},
};

export default withNextIntl(nextConfig);
