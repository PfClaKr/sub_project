'use client';

import { Select } from "@/components/ui/Select";
import { MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLabels } from "@/libs/labels";
import { REGIONS } from "@/libs/constants";
import { useRegion } from "@/libs/region";
import { RegionSelect } from "@/styles/styledCommunity";

// RegionChip switches the region filter shared by the hub and boards.
export function RegionChip() {
	const t = useTranslations("common");
	const L = useLabels();
	const { city, setCity } = useRegion();
	return (
		<RegionSelect>
			<MapPin size={16} aria-hidden />
			<span className="sr-only">{t("region")}</span>
			<Select
				value={city}
				onChange={setCity}
				options={[{ value: "", label: t("allRegions") }, ...REGIONS.map(r => ({ value: r, label: L.enum("region", r) }))]}
			/>
		</RegionSelect>
	);
}
