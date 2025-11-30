import {
  LuBuilding2,
  LuClipboardList,
  LuClock,
  LuFileSpreadsheet,
  LuFileText,
  LuFlaskConical,
  LuGraduationCap,
  LuLayoutGrid,
  LuList,
  LuPill,
  LuReceipt,
  LuSettings,
  LuStethoscope,
  LuTestTube,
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
    id: 3,
    title: "Doctors",
    icon: <LuStethoscope className="icon" />,
    url: "/dashboard/doctors",
  },
  {
    id: 2,
    title: "Patients",
    icon: <LuUsers className="icon" />,
    url: "/dashboard/patients",
  },
  {
    id: 4,
    title: "Appointments",
    icon: <LuClipboardList className="icon" />,
    url: "/dashboard/appointments",
  },
  {
    id: 5,
    title: "Queue",
    icon: <LuClock className="icon" />,
    url: "/dashboard/queue",
  },
  {
    id: 8,
    title: "Prescriptions",
    icon: <LuFileText className="icon" />,
    url: "/dashboard/prescriptions",
  },
  {
    id: 7,
    title: "Test Orders",
    icon: <LuTestTube className="icon" />,
    url: "/dashboard/test-orders",
  },
  {
    id: 16,
    title: "Lab Tests",
    icon: <LuFlaskConical className="icon" />,
    url: "/dashboard/lab-tests",
  },
  {
    id: 6,
    title: "Bills",
    icon: <LuReceipt className="icon" />,
    url: "/dashboard/bills",
  },
  {
    id: 9,
    title: "Departments",
    icon: <LuBuilding2 className="icon" />,
    url: "/dashboard/departments",
  },
  {
    id: 10,
    title: "Specializations",
    icon: <LuGraduationCap className="icon" />,
    url: "/dashboard/specializations",
  },
  {
    id: 12,
    title: "Medicines",
    icon: <LuPill className="icon" />,
    url: "/dashboard/medicines",
  },
  {
    id: 13,
    title: "Labs",
    icon: <LuFlaskConical className="icon" />,
    url: "/dashboard/labs",
  },
  {
    id: 11,
    title: "Test Catalog",
    icon: <LuFlaskConical className="icon" />,
    url: "/dashboard/tests",
  },
  {
    id: 17,
    title: "Test Templates",
    icon: <LuFileSpreadsheet className="icon" />,
    url: "/dashboard/test-templates",
  },
  {
    id: 14,
    title: "Categories",
    icon: <LuList className="icon" />,
    url: "/dashboard/categories",
  },
  {
    id: 15,
    title: "Settings",
    icon: <LuSettings className="icon" />,
    url: "/dashboard/settings",
  },
];
