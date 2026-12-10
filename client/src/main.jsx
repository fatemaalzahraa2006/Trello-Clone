import { BoardsProvider } from './context/BoardsContext'
import { StrictMode } from 'react'
// strict mode is a tool for highlighting potential problems in an application. Like Fragment, StrictMode does not render any visible UI. It activates additional checks and warnings for its descendants.
// one of its use cases is to identify components with unsafe lifecycles, legacy API usage, and other side effects that may cause bugs in the future. It also helps with detecting unexpected side effects and ensuring that components are resilient to changes in the React API.
import { createRoot } from 'react-dom/client'
// createRoot allows you to create a root for rendering your React application. It replaces the older ReactDOM.render() method and provides better performance and improved features for concurrent rendering. The createRoot function takes a DOM element as an argument and returns a root object that can be used to render your React components.
import { BrowserRouter } from 'react-router-dom'
import { ToastProvider } from './context/ToastContext'
import { AuthProvider } from './context/AuthContext'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  //context providers A Provider makes shared information available to components nested inside it.
  <StrictMode>
    <BrowserRouter> 
      <AuthProvider>
        <ToastProvider>
          <BoardsProvider>
           <App />
          </BoardsProvider>
       </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
