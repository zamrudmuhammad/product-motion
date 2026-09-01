import { Button } from "@product-show/ui/components/button";
import { useState } from "react";

export function CreateFolderDialog({
	onCreate,
	onCancel,
}: {
	onCreate: (name: string) => void;
	onCancel: () => void;
}) {
	const [newFolderName, setNewFolderName] = useState("");

	const handleCreate = (e: React.FormEvent) => {
		e.preventDefault();
		if (!newFolderName.trim()) return;
		onCreate(newFolderName.trim());
	};

	return (
		<form onSubmit={handleCreate} className="mb-2 space-y-1.5">
			<input
				type="text"
				value={newFolderName}
				onChange={(e) => setNewFolderName(e.target.value)}
				placeholder="Folder name..."
				aria-label="Folder name"
				className="h-7 w-full rounded border border-border bg-white px-2 text-xs outline-none focus:border-foreground"
			/>
			<div className="flex items-center gap-1.5">
				<Button size="xs" type="submit" className="h-6 flex-1 text-[11px]">
					Create
				</Button>
				<Button
					size="xs"
					variant="ghost"
					type="button"
					onClick={() => {
						onCancel();
						setNewFolderName("");
					}}
					className="h-6 text-[11px]"
				>
					Cancel
				</Button>
			</div>
		</form>
	);
}
