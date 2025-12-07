import {
  LuBuilding2,
  LuCalendarDays,
  LuFlaskConical,
  LuLayoutGrid,
  LuReceipt,
  LuSettings,
  LuShield,
  LuStethoscope,
  LuUsers,
} from "react-icons/lu";

export interface SubMenuItem {
  id: number;
  title: string;
  url: string;
}

export interface MenuItem {
  id: number;
  title: string;
  icon: React.ReactElement;
  url?: string;
  baseUrl?: string;
  submenu?: SubMenuItem[];
}

export const menuList: MenuItem[] = [
  {
    id: 1,
    title: "Dashboard",
    icon: <LuLayoutGrid className="icon" />,
    url: "/dashboard",
  },
  {
    id: 2,
    title: "Patients",
    icon: <LuUsers className="icon" />,
    url: "/dashboard/patients",
  },
  {
    id: 3,
    title: "Doctors",
    icon: <LuStethoscope className="icon" />,
    url: "/dashboard/doctors",
  },
  // Appointments Group
  {
    id: 4,
    title: "Appointments",
    icon: <LuCalendarDays className="icon" />,
    baseUrl: "/dashboard/appointments",
    submenu: [
      { id: 41, title: "All Appointments", url: "/dashboard/appointments" },
      { id: 42, title: "Queue", url: "/dashboard/queue" },
      { id: 43, title: "Prescriptions", url: "/dashboard/prescriptions" },
    ],
  },
  // Lab & Tests Group
  {
    id: 5,
    title: "Laboratory",
    icon: <LuFlaskConical className="icon" />,
    baseUrl: "/dashboard/lab",
    submenu: [
      { id: 51, title: "Test Orders", url: "/dashboard/test-orders" },
      { id: 52, title: "Lab Tests", url: "/dashboard/lab-tests" },
      { id: 53, title: "Lab Reviews", url: "/dashboard/lab-reviews" },
      { id: 54, title: "Test Catalog", url: "/dashboard/tests" },
      { id: 55, title: "Test Templates", url: "/dashboard/test-templates" },
      { id: 56, title: "Labs", url: "/dashboard/labs" },
    ],
  },
  {
    id: 6,
    title: "Bills",
    icon: <LuReceipt className="icon" />,
    url: "/dashboard/bills",
  },
  // Administration Group
  {
    id: 7,
    title: "Administration",
    icon: <LuBuilding2 className="icon" />,
    baseUrl: "/dashboard/admin",
    submenu: [
      { id: 71, title: "Departments", url: "/dashboard/departments" },
      { id: 72, title: "Specializations", url: "/dashboard/specializations" },
      { id: 73, title: "Medicines", url: "/dashboard/medicines" },
      { id: 74, title: "Categories", url: "/dashboard/categories" },
    ],
  },
  {
    id: 8,
    title: "Settings",
    icon: <LuSettings className="icon" />,
    url: "/dashboard/settings",
  },
  // Role Permissions
  {
    id: 9,
    title: "Role Permissions",
    icon: <LuShield className="icon" />,
    baseUrl: "/dashboard/settings/roles",
    submenu: [
      { id: 91, title: "Roles", url: "/dashboard/settings/roles" },
      { id: 92, title: "Users", url: "/dashboard/settings/users" },
    ],
  },
];
