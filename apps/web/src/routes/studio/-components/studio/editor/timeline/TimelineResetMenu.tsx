import type { Icon } from "@phosphor-icons/react";
import {
	ArrowClockwise,
	Check,
	PaintBrushBroad,
	Stack,
	TextAa,
	Timer,
	Warning,
	X,
} from "@phosphor-icons/react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogMedia,
	AlertDialogTitle,
} from "@product-show/ui/components/alert-dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@product-show/ui/components/dropdown-menu";
import { useState } from "react";

/**
 * One entry per reset action (style / text / items — see
 * `layout/layout-items.ts`'s `defaultStyleConfig`/`defaultTextContent`/
 * `defaultLayoutPlacement`). Adding a 4th reset action is one object here,
 * not new dialog/menu markup. `resets`/`keeps` render as short bullet
 * lists in the confirm dialog instead of one long paragraph. `hint` is the
 * one-line blurb shown under the label in the dropdown, so the user can
 * tell the three options apart without opening the confirm dialog first.
 */
interface ResetOption {
	id: string;
	label: string;
	icon: Icon;
	hint: string;
	resets: string[];
	keeps: string[];
	onConfirm: () => void;
	/** Red/danger styling in both the dropdown row and the confirm dialog's action button — reserved for "Full Reset" (combines every OTHER reset action at once), not any single-purpose reset. */
	destructive?: boolean;
}

export function TimelineResetMenu({
	onResetStyle,
	onResetText,
	onResetItems,
	onResetClipDuration,
}: {
	onResetStyle: () => void;
	onResetText: () => void;
	onResetItems: () => void;
	onResetClipDuration: () => void;
}) {
	const [menuOpen, setMenuOpen] = useState(false);
	const [pending, setPending] = useState<ResetOption | null>(null);

	const options: ResetOption[] = [
		{
			id: "style",
			label: "Reset Style",
			icon: PaintBrushBroad,
			hint: "Kembalikan radius, skala, badge, & transisi ke default",
			resets: [
				"Radius kartu & skala zona",
				"Badge & mata uang",
				"Transisi kartu (Motion)",
			],
			keeps: [
				"Item & posisinya",
				"Background",
				"Teks brand/CTA & logo yang kamu isi",
			],
			onConfirm: onResetStyle,
		},
		{
			id: "text",
			label: "Reset Teks ke Default",
			icon: TextAa,
			hint: "Kembalikan headline, brand, & label CTA ke teks template",
			resets: ["Headline, nama brand, & label CTA — kembali ke teks template"],
			keeps: [
				"Item & posisinya",
				"Style",
				"Background",
				"Logo yang kamu upload",
			],
			onConfirm: onResetText,
		},
		{
			id: "items",
			label: "Reset Semua Elemen Item",
			icon: Stack,
			hint: "Kembalikan posisi item & hapus item custom yang ditambahkan",
			resets: [
				"Posisi semua item ke default template",
				"Item custom (text/image) yang kamu tambahkan — dihapus",
			],
			keeps: ["Style (warna, radius, dll)", "Teks brand/CTA", "Background"],
			onConfirm: onResetItems,
		},
		{
			id: "clip-duration",
			label: "Reset Durasi Klip",
			icon: Timer,
			hint: "Kembalikan durasi tampil & transisi tiap produk ke default",
			resets: [
				"Durasi tampil tiap produk (hasil drag handle timeline) — kembali merata",
				"Transisi per-klip yang kamu atur manual — kembali ke default project",
			],
			keeps: ["Urutan produk", "Style", "Teks", "Item & posisinya"],
			onConfirm: onResetClipDuration,
		},
		{
			id: "full",
			label: "Full Reset",
			icon: Warning,
			hint: "Kembalikan style, teks, & item ke default sekaligus",
			resets: [
				"Radius kartu, skala zona, badge, & transisi kartu",
				"Headline, nama brand, & label CTA",
				"Posisi semua item, item custom yang ditambahkan — dihapus",
			],
			keeps: ["Durasi tampil & transisi tiap produk", "Background"],
			// Combines the three OTHER resets — deliberately excludes
			// `onResetClipDuration` per an explicit user decision (clip
			// duration/timing is project pacing the user tuned by hand, not
			// something a "reset everything" action should touch).
			onConfirm: () => {
				onResetStyle();
				onResetText();
				onResetItems();
			},
			destructive: true,
		},
	];

	return (
		<>
			<DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
				<DropdownMenuTrigger
					className="inline-flex h-7 items-center gap-1 rounded-md border border-transparent bg-white px-2 text-[11px] font-medium text-foreground hover:border-border/60 hover:bg-muted"
					aria-label="Opsi reset"
					title="Reset"
				>
					<ArrowClockwise className="size-3.5 text-muted-foreground" />
					Reset
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start" className="w-64">
					{options.map((option) => {
						const OptionIcon = option.icon;
						return (
							<div key={option.id}>
								{option.destructive && <DropdownMenuSeparator />}
								<DropdownMenuItem
									className={`flex-col items-start gap-0.5 py-2 ${
										option.destructive
											? "text-destructive focus:text-destructive"
											: ""
									}`}
									onSelect={() => {
										setMenuOpen(false);
										setPending(option);
									}}
								>
									<span
										className={`flex items-center gap-1.5 font-medium ${
											option.destructive
												? "text-destructive"
												: "text-foreground"
										}`}
									>
										<OptionIcon className="size-3.5 shrink-0" />
										{option.label}
									</span>
									<span className="pl-5 text-[10px] leading-tight text-muted-foreground">
										{option.hint}
									</span>
								</DropdownMenuItem>
							</div>
						);
					})}
				</DropdownMenuContent>
			</DropdownMenu>
			<AlertDialog
				open={pending != null}
				onOpenChange={(open) => {
					if (!open) setPending(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogMedia>
							{pending ? <pending.icon /> : <ArrowClockwise />}
						</AlertDialogMedia>
						<AlertDialogTitle>{pending?.label}</AlertDialogTitle>
					</AlertDialogHeader>
					{pending && (
						<div className="space-y-2 text-[12px]">
							<ul className="space-y-1">
								{pending.resets.map((item) => (
									<li
										key={item}
										className="flex items-start gap-1.5 text-foreground"
									>
										<Check className="mt-0.5 size-3 shrink-0 text-primary" />
										{item}
									</li>
								))}
							</ul>
							<ul className="space-y-1">
								{pending.keeps.map((item) => (
									<li
										key={item}
										className="flex items-start gap-1.5 text-muted-foreground"
									>
										<X className="mt-0.5 size-3 shrink-0" />
										{item} (tidak berubah)
									</li>
								))}
							</ul>
						</div>
					)}
					<AlertDialogFooter>
						<AlertDialogCancel>Batal</AlertDialogCancel>
						<AlertDialogAction
							variant={pending?.destructive ? "destructive" : "default"}
							onClick={() => {
								pending?.onConfirm();
								setPending(null);
							}}
						>
							Reset
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
