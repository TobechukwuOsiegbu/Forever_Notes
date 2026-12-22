import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { waitForAuthReady } from "@/integrations/firebase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const user = await waitForAuthReady();
    if (!user || !user.emailVerified) throw redirect({ to: "/auth" });
    return { user };
  },
  component: () => <Outlet />,
});
