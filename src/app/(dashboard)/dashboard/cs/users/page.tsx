// This file creates a route link to the user management view
// CS team can access user management via the admin user management view since we updated the protected route
import { UserManagementView } from "@/app/modules/dashboard/admin/ui/views/user-management-view";

export default function CSUsersPage() {
    return <UserManagementView />;
}
