// nested routes are a way to organize your application's routing structure by allowing you to define routes within other routes. This is useful for creating layouts or sections of your application that share common components or functionality. In this case, the ProtectedRoute component is used to wrap around other routes that require authentication, ensuring that only authenticated users can access those routes.
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth()

  // Wait until the saved session has been checked
  if (loading) {
    return <p>Loading...</p>
  }

  // Redirect logged-out users to login
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Allow authenticated users to access the requested page
  return <Outlet />
}

export default ProtectedRoute
