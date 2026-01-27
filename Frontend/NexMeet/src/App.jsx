import { Route, BrowserRouter as Router, Routes } from 'react-router-dom'
import LandingPage from './pages/landing.jsx'
import Authentication from './pages/authentication.jsx'
import VideoMeet from './pages/VideoMeet.jsx'
import Home from './pages/home.jsx'
import History from './pages/history.jsx'
import './App.css'

function App() {

  return (
    <>
      <Router>
        <Routes>
          <Route path='/' element={<LandingPage />} />
          <Route path='/auth' element={<Authentication />} />
          <Route path='/home' element={<Home />} />
          <Route path='/history' element={<History />} />
          <Route path='/:url' element={<VideoMeet />} />
        </Routes>
      </Router>
    </>
  )
}

export default App
