import { createRouteHandler } from "uploadthing/next";
import { ourFileRouter } from "./core";

// Export standard App Router route handler methods for GET and POST requests
export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
});
