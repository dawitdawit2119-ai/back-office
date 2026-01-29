"use client";

import { useState } from "react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus,
  Search,
  Mail,
  Phone,
  UserPlus,
  Send,
  UserCheck,
  UserX,
  RefreshCw,
} from "lucide-react";
import { User, UserRole } from "@/types";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { handleApiError } from "@/lib/error-handler";
import { toast } from "sonner";

const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().min(10, "Please enter a valid phone number"),
  role: z.enum(["shipper", "transporter", "cs"]),
  employeeId: z.string().optional(),
});

type CreateUserForm = z.infer<typeof createUserSchema>;

// Mock data - replace with API call
const mockUsers: User[] = [
  {
    id: "1",
    name: "Abebe Bikila",
    email: "abebe@example.com",
    phone: "+251911234567",
    role: "shipper",
    createdAt: "2024-01-15T10:00:00Z",
    updatedAt: "2024-01-15T10:00:00Z",
  },
  {
    id: "2",
    name: "Kebede Molla",
    email: "kebede@example.com",
    phone: "+251911234568",
    role: "transporter",
    createdAt: "2024-01-14T09:00:00Z",
    updatedAt: "2024-01-14T09:00:00Z",
  },
  {
    id: "3",
    name: "Saba Tadesse",
    email: "saba@example.com",
    phone: "+251911234569",
    role: "shipper",
    createdAt: "2024-01-13T08:00:00Z",
    updatedAt: "2024-01-13T08:00:00Z",
  },
  {
    id: "4",
    name: "Dani Belay",
    email: "dani@wetruck.com",
    phone: "+251911234570",
    role: "cs",
    employeeId: "EMP002",
    createdAt: "2024-01-12T07:00:00Z",
    updatedAt: "2024-01-12T07:00:00Z",
  },
];

const roleLabels: Record<UserRole, string> = {
  admin: "Admin",
  cs: "CS Team",
  shipper: "Shipper",
  transporter: "Transporter",
};

const roleColors: Record<UserRole, string> = {
  admin: "bg-purple-500",
  cs: "bg-blue-500",
  shipper: "bg-brand-primary",
  transporter: "bg-orange-500",
};

export const UserManagementView = () => {
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<UserRole | "all">("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<CreateUserForm>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      role: "shipper",
      employeeId: "",
    },
  });

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.phone?.includes(searchQuery);
    const matchesRole = roleFilter === "all" || user.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const onSubmit = async (data: CreateUserForm) => {
    setIsLoading(true);
    try {
      // TODO: Replace with actual API call
      // const newUser = await api.createUser(data);

      // Mock: Generate temporary password
      const tempPassword = `Temp${Math.random().toString(36).slice(-8)}`;

      // Mock: Create user
      const newUser: User = {
        id: Date.now().toString(),
        name: data.name,
        email: data.email,
        phone: data.phone,
        role: data.role,
        employeeId: data.employeeId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setUsers([...users, newUser]);

      // TODO: Send credentials via email/SMS
      console.log("Sending credentials:", {
        email: data.email,
        password: tempPassword,
      });

      // Show success message
      toast.success(
        "User created successfully! Credentials sent to " + data.email,
      );

      form.reset();
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error("Error creating user:", error);
      handleApiError(error, form, "Failed to create user. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendCredentials = async (user: User) => {
    // TODO: Implement send credentials API call
    toast.info(`Credentials will be sent to ${user.email}`);
  };

  const handleSuspendUser = async (userId: string) => {
    // TODO: Implement suspend user API call
    setUsers(
      users.map((u) => (u.id === userId ? { ...u, status: "suspended" } : u)),
    );
  };

  const handleActivateUser = async (userId: string) => {
    // TODO: Implement activate user API call
    setUsers(
      users.map((u) => (u.id === userId ? { ...u, status: "active" } : u)),
    );
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    try {
      const data = await api.getUsers();
      if (Array.isArray(data)) {
        setUsers(data);
        toast.success("Users refreshed from server");
      } else {
        // If data is not an array (e.g. empty response or different structure),
        // we might want to handle it or just keep current state
        toast.info("Data refreshed");
      }
    } catch (error) {
      console.error("Refresh failed:", error);
      handleApiError(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
                User Management
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                Create and manage user accounts for Shippers, Transporters, and
                CS Team
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading}
              className="h-10"
            >
              <RefreshCw
                className={cn("mr-2 h-4 w-4", isLoading && "animate-spin")}
              />
              Refresh
            </Button>
            <Dialog
              open={isCreateDialogOpen}
              onOpenChange={setIsCreateDialogOpen}
            >
              <DialogTrigger asChild>
                <Button className="bg-brand-primary hover:bg-brand-primary/90 h-10">
                  <Plus className="mr-2 h-4 w-4" />
                  Create User
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Create New User</DialogTitle>
                  <DialogDescription>
                    Create a new user account and send them login credentials
                    via email.
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="space-y-4"
                  >
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>Email Address</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="user@example.com"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="+251911234567" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="role"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel required>Role</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a role" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="shipper">Shipper</SelectItem>
                              <SelectItem value="transporter">
                                Transporter
                              </SelectItem>
                              <SelectItem value="cs">CS Team</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="employeeId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Employee ID (Optional - for CS Team)
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="EMP001" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsCreateDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="bg-brand-primary hover:bg-brand-primary/90"
                      >
                        {isLoading ? (
                          <>
                            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                            Creating...
                          </>
                        ) : (
                          <>
                            <UserPlus className="mr-2 h-4 w-4" />
                            Create & Send Credentials
                          </>
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters */}
        <Card className="mt-6">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <Input
                  placeholder="Search by name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select
                value={roleFilter}
                onValueChange={(value) =>
                  setRoleFilter(value as UserRole | "all")
                }
              >
                <SelectTrigger className="w-full xl:w-[180px]">
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="shipper">Shipper</SelectItem>
                  <SelectItem value="transporter">Transporter</SelectItem>
                  <SelectItem value="cs">CS Team</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>Users ({filteredUsers.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Mobile Users View */}
            <div className="grid grid-cols-1 gap-4 xl:hidden">
              {isLoading ? (
                // Mobile Loading Skeletons
                Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="p-4 border rounded-lg space-y-3 bg-zinc-50 dark:bg-zinc-900/50"
                  >
                    <div className="flex justify-between items-start">
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                    <div className="space-y-2">
                      <Skeleton className="h-3 w-40" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <Skeleton className="h-5 w-20 rounded-full" />
                      <div className="flex gap-2">
                        <Skeleton className="h-8 w-8 rounded-md" />
                        <Skeleton className="h-8 w-8 rounded-md" />
                      </div>
                    </div>
                  </div>
                ))
              ) : filteredUsers.length === 0 ? (
                <div className="py-8 text-center text-zinc-500">
                  No users found
                </div>
              ) : (
                filteredUsers.map((user) => (
                  <div
                    key={user.id}
                    className="p-4 border rounded-lg space-y-3 bg-zinc-50 dark:bg-zinc-900/50"
                  >
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-bold text-zinc-900 dark:text-zinc-100">
                          {user.name}
                        </p>
                        {user.employeeId && (
                          <p className="text-[10px] text-zinc-500">
                            {user.employeeId}
                          </p>
                        )}
                      </div>
                      <Badge
                        variant={
                          user.status === "active" || !user.status
                            ? "success"
                            : "destructive"
                        }
                        className="text-[10px] px-1.5 h-5"
                      >
                        {user.status === "active" || !user.status
                          ? "Active"
                          : "Suspended"}
                      </Badge>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                        <Mail className="h-3 w-3" />
                        <span className="text-xs">{user.email}</span>
                      </div>
                      {user.phone && (
                        <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                          <Phone className="h-3 w-3" />
                          <span className="text-xs">{user.phone}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t mt-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] border-0 text-white px-2",
                          roleColors[user.role],
                        )}
                      >
                        {roleLabels[user.role]}
                      </Badge>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSendCredentials(user)}
                          className="h-8 w-8 p-0"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                        {user.status === "active" || !user.status ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSuspendUser(user.id)}
                            className="h-8 w-8 p-0"
                          >
                            <UserX className="h-4 w-4 text-red-500" />
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleActivateUser(user.id)}
                            className="h-8 w-8 p-0"
                          >
                            <UserCheck className="h-4 w-4 text-green-500" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Users Table */}
            <div className="hidden xl:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-zinc-50 dark:bg-zinc-900/50">
                  <tr className="border-b border-zinc-100 dark:border-zinc-800">
                    <th className="px-4 py-3 font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                      User
                    </th>
                    <th className="px-4 py-3 font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                      Contact
                    </th>
                    <th className="px-4 py-3 font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                      Role
                    </th>
                    <th className="px-4 py-3 font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                      Status
                    </th>
                    <th className="px-4 py-3 font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest">
                      Created
                    </th>
                    <th className="px-4 py-3 font-bold text-zinc-800 dark:text-zinc-300 uppercase text-xs tracking-widest text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50 dark:divide-zinc-800">
                  {isLoading ? (
                    // Table Loading Skeletons
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        <td className="py-3">
                          <Skeleton className="h-4 w-32" />
                        </td>
                        <td className="py-3">
                          <Skeleton className="h-4 w-48" />
                        </td>
                        <td className="py-3">
                          <Skeleton className="h-5 w-20 rounded-full" />
                        </td>
                        <td className="py-3">
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </td>
                        <td className="py-3">
                          <Skeleton className="h-4 w-20" />
                        </td>
                        <td className="py-3 text-right">
                          <Skeleton className="h-8 w-20 ml-auto" />
                        </td>
                      </tr>
                    ))
                  ) : filteredUsers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="py-8 text-center text-zinc-500"
                      >
                        No users found
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((user) => (
                      <tr
                        key={user.id}
                        className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/50"
                      >
                        <td className="py-3">
                          <div className="font-medium text-zinc-900 dark:text-zinc-100">
                            {user.name}
                          </div>
                          {user.employeeId && (
                            <div className="text-xs text-zinc-500">
                              {user.employeeId}
                            </div>
                          )}
                        </td>
                        <td className="py-3">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                              <Mail className="h-3 w-3" />
                              <span className="text-xs">{user.email}</span>
                            </div>
                            {user.phone && (
                              <div className="flex items-center gap-2 text-zinc-500 dark:text-zinc-400">
                                <Phone className="h-3 w-3" />
                                <span className="text-xs">{user.phone}</span>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="py-3">
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-xs font-semibold border-0 text-white",
                              roleColors[user.role],
                            )}
                          >
                            {roleLabels[user.role]}
                          </Badge>
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={
                              user.status === "active" || !user.status
                                ? "success"
                                : "destructive"
                            }
                            className="text-xs"
                          >
                            {user.status === "active" || !user.status
                              ? "Active"
                              : "Suspended"}
                          </Badge>
                        </td>
                        <td className="py-3 text-xs text-zinc-500">
                          {user.createdAt
                            ? new Date(user.createdAt).toLocaleDateString()
                            : "N/A"}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSendCredentials(user)}
                              className="h-8 w-8 p-0"
                              title="Send Credentials"
                            >
                              <Send className="h-4 w-4" />
                            </Button>
                            {user.status === "active" || !user.status ? (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSuspendUser(user.id)}
                                className="h-8 w-8 p-0"
                                title="Suspend User"
                              >
                                <UserX className="h-4 w-4" />
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleActivateUser(user.id)}
                                className="h-8 w-8 p-0"
                                title="Activate User"
                              >
                                <UserCheck className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
};
