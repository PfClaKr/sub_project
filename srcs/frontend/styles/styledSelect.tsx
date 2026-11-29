'use client';

import styled from "styled-components";
import palette, { radius } from "@/theme/colorPalette";

// components/ui/Select.tsx. The trigger also carries the class
// `itnyang-select`, which is what page styles target to size it
// (e.g. `.itnyang-select { width: auto; }` in a toolbar).

export const SelectWrap = styled.span`
	position: relative;
	display: inline-flex;
	flex-wrap: wrap;
	max-width: 100%;
	vertical-align: middle;
`;

// Looks like the text inputs. Global button styles are overridden here;
// the background goes through --select-bg so a page can tint it (the
// region chip) without the global button hover colour winning.
export const SelectTrigger = styled.button`
	display: inline-flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	/* Fills the wrapper even under a page's width: auto, so a stretched
	   form field is full width like a native select was. */
	flex: 1 1 auto;
	width: 100%;
	min-width: 0;
	padding: 10px 12px;
	border: 1px solid ${palette.border};
	border-radius: ${radius.sm};
	font: inherit;
	font-weight: 400;
	color: inherit;
	text-align: left;
	background-color: var(--select-bg, ${palette.bg});
	transition: border-color 0.15s;

	&:hover:not(:disabled) {
		background-color: var(--select-bg, ${palette.bg});
		border-color: ${palette.muted};
	}
	/* A submit failed while this required field was empty. */
	&[aria-invalid="true"],
	&[aria-invalid="true"]:hover:not(:disabled) {
		border-color: ${palette.danger};
	}
	&:focus-visible,
	&[aria-expanded="true"] {
		outline: 2px solid ${palette.accent};
		outline-offset: 0;
		border-color: transparent;
	}
	&:disabled {
		opacity: 1;
		cursor: not-allowed;
		color: ${palette.muted};
		background-color: ${palette.surface};
	}

	> svg {
		flex: none;
		color: ${palette.muted};
		transition: transform 0.15s;
	}
	&[aria-expanded="true"] > svg {
		transform: rotate(180deg);
	}
`;

// Every label is stacked in one grid cell, so the trigger is as wide as
// its longest option (like a native select) and does not jump when the
// value changes; only the current one is visible.
export const SelectValue = styled.span`
	flex: 1;
	min-width: 0;
	display: grid;
	grid-template-columns: minmax(0, 1fr);

	> span {
		grid-area: 1 / 1;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	> span[aria-hidden] {
		visibility: hidden;
	}
	> span[data-placeholder] {
		color: ${palette.muted};
	}
`;

export const SelectList = styled.ul`
	position: fixed;
	z-index: 1000;
	margin: 0;
	padding: 4px;
	list-style: none;
	max-width: calc(100vw - 16px);
	overflow-y: auto;
	overscroll-behavior: contain;
	font-size: 15px;
	font-weight: 400;
	color: ${palette.text};
	background: ${palette.bg};
	border: 1px solid ${palette.border};
	border-radius: ${radius.md};
	box-shadow: 0 12px 32px rgba(16, 23, 80, 0.16);
	animation: itnyang-select-in 0.12s ease-out;

	@keyframes itnyang-select-in {
		from {
			opacity: 0;
			transform: translateY(-4px);
		}
	}
`;

export const SelectOption = styled.li`
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 9px 10px;
	border-radius: ${radius.sm};
	white-space: nowrap;
	cursor: pointer;
	user-select: none;

	&[data-active] {
		background: ${palette.surface};
	}
	&[aria-selected="true"] {
		color: ${palette.primary};
		font-weight: 600;
	}
	&[aria-disabled="true"] {
		color: ${palette.muted};
		opacity: 0.6;
		cursor: not-allowed;
	}
	svg {
		flex: none;
	}
`;

// Shown under a required select after a failed submit.
export const SelectError = styled.span`
	flex-basis: 100%;
	margin-top: 4px;
	font-size: 13px;
	font-weight: 400;
	color: ${palette.danger};
`;
