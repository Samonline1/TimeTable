import { RouterProvider, createBrowserRouter } from "react-router-dom";
import AppShell from "./components/AppShell.jsx";
import Home from "./components/Home.jsx";
import TimetableSelector from "./components/TimetableSelector.jsx";
import TimeTable from "./components/TimeTable.jsx";
import History from "./components/History.jsx";
import Jobs from "./components/Jobs.jsx";
import TrustHire from "./components/TrustHire.jsx";
import RoomLocator from "./components/RoomLocator.jsx";
import HelpContacts from "./components/HelpContacts.jsx";
import Notifications from "./components/Notifications.jsx";
import ProjectsPage from "./components/ProjectsPage.jsx";
import CreateProjectPage from "./components/CreateProjectPage.jsx";
import LostFoundPage from "./components/LostFoundPage.jsx";
import ReportItemPage from "./components/ReportItemPage.jsx";
import AdminLoginPage from "./components/AdminLoginPage.jsx";
import AdminDashboardPage from "./components/AdminDashboardPage.jsx";
import Assignment from "./components/assignments/Assignment.jsx";
import NotFound from "./components/NotFound.jsx";

const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
      {
        path: "/timetable",
        element: <TimetableSelector />,
      },
      {
        path: "/history",
        element: <History />,
      },
      {
        path: "/jobs",
        element: <Jobs />,
      },
      {
        path: "/trust-hire",
        element: <TrustHire />,
      },
      {
        path: "/rooms",
        element: <RoomLocator />,
      },
      {
        path: "/help",
        element: <HelpContacts />,
      },
      {
        path: "/notifications",
        element: <Notifications />,
      },
      {
        path: "/projects",
        element: <ProjectsPage />,
      },
      {
        path: "/projects/create",
        element: <CreateProjectPage />,
      },
      {
        path: "/lost-found",
        element: <LostFoundPage />,
      },
      {
        path: "/lost-found/report",
        element: <ReportItemPage />,
      },
      {
        path: "/admin/login",
        element: <AdminLoginPage />,
      },
      {
        path: "/admin/dashboard",
        element: <AdminDashboardPage />,
      },
      {
        path: "/:courseId/:branchId/:semId",
        element: <TimeTable />,
      },
      {
        path: "/assignments",
        element: <Assignment />,
      },
      {
        path: "/assignments/:custom",
        element: <Assignment />,
      },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
