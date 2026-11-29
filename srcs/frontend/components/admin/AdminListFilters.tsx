'use client';

import { Select } from "@/components/ui/Select";
import { FilterForm } from "@/styles/styledAdmin";
import { useTranslations } from "next-intl";

type SelectFilter = { name: string; label: string; value: string; options: { value: string; label: string }[] };

// A plain GET form: the server page does the filtering, so there is no
// client state to keep in sync. Submitting resets to page 1 because the
// form carries no page field. Without `search` there is no text field.
export function AdminListFilters({ search, placeholder, selects = [] }: {
	search?: string;
	placeholder?: string;
	selects?: SelectFilter[];
}) {
	const t = useTranslations("admin");
	return (
		<FilterForm method="get" role="search">
			{search !== undefined && (
				<label>
					{t("search")}
					<input type="search" name="q" defaultValue={search} placeholder={placeholder} />
				</label>
			)}
			{selects.map(s => (
				<label key={s.name}>
					{s.label}
					<Select name={s.name} defaultValue={s.value} options={s.options} />
				</label>
			))}
			<button type="submit">{t("apply")}</button>
		</FilterForm>
	);
}
