"use client";

import { useState, useMemo } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import type { Organization } from "@/app/modules/dashboard/cs/organization/hooks/use-organizations";

interface OrganizationComboboxProps {
    value: number | null;
    onChange: (value: number | null) => void;
    organizations: Organization[];
    error?: boolean;
}

export function OrganizationCombobox({
    value,
    onChange,
    organizations,
    error,
}: OrganizationComboboxProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");

    const filteredOrgs = useMemo(() => {
        if (!search.trim()) return organizations;
        const lower = search.toLowerCase();
        return organizations.filter(
            (org) =>
                (org.name || "").toLowerCase().includes(lower) ||
                String(org.id).includes(lower)
        );
    }, [organizations, search]);

    const selectedOrg = organizations.find((o) => o.id === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "w-full justify-between font-normal",
                        !value && "text-muted-foreground",
                        error && "border-destructive focus-visible:ring-destructive"
                    )}
                >
                    {selectedOrg
                        ? `${selectedOrg.name || "Unnamed"} (#${selectedOrg.id})`
                        : "Select organization..."}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0" align="start">
                <div className="flex items-center border-b px-3">
                    <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
                    <Input
                        placeholder="Search organization..."
                        className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50 border-none focus-visible:ring-0 px-0"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="max-h-[300px] overflow-y-auto p-1">
                    {filteredOrgs.length === 0 ? (
                        <p className="p-4 text-sm text-muted-foreground text-center">
                            No organization found.
                        </p>
                    ) : (
                        <div className="flex flex-col gap-1">
                            {filteredOrgs.map((org) => (
                                <button
                                    key={org.id}
                                    onClick={() => {
                                        onChange(org.id);
                                        setOpen(false);
                                    }}
                                    className={cn(
                                        "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none hover:bg-accent hover:text-accent-foreground w-full text-left",
                                        value === org.id && "bg-accent text-accent-foreground"
                                    )}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === org.id ? "opacity-100" : "opacity-0"
                                        )}
                                    />
                                    <div className="flex flex-col">
                                        <span className="font-medium">{org.name || "Unnamed"}</span>
                                        <span className="text-xs text-muted-foreground">ID: {org.id}</span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
