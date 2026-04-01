import { Route, Switch } from "wouter";
import { Toaster } from "sonner";
import Home from "./pages/Home";
import Admin from "./pages/Admin";
import ThankYou from "./pages/ThankYou";

function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-6xl font-black text-gray-300 mb-4">404</h1>
        <p className="text-gray-500 mb-6">找不到此頁面</p>
        <a href="/" className="text-blue-600 hover:underline font-semibold">回首頁</a>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Toaster position="top-center" richColors />
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/admin" component={Admin} />
        <Route path="/thank-you" component={ThankYou} />
        <Route component={NotFound} />
      </Switch>
    </>
  );
}
