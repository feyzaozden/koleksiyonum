import '@fontsource-variable/fraunces'
import '@fontsource-variable/plus-jakarta-sans'
import './styles/tokens.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import App from './App'
import DismissDetails from './components/DismissDetails'
import { FriendsProvider } from './context/FriendsContext'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <DismissDetails />
    <BrowserRouter>
      <AuthProvider>
        <FriendsProvider><App /></FriendsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
