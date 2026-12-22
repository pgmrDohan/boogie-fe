import {QueryClient} from "@tanstack/react-query";

// One client for the app, shared by React (QueryClientProvider) and by route
// clientLoaders, which run outside React.
export const queryClient = new QueryClient({
  defaultOptions: {queries: {retry: 1, refetchOnWindowFocus: false}},
});
