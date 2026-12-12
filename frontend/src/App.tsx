import { Route, Routes } from 'react-router-dom'
import AuthProvider from './components/AuthProvider'
import MobileLayout from './components/MobileLayout'
import RequireAuth from './components/RequireAuth'
import Admin from './pages/Admin'
import AirportMap from './pages/AirportMap'
import Baggage from './pages/Baggage'
import FlightDetail from './pages/FlightDetail'
import FlightSearchForm from './pages/FlightSearchForm'
import Home from './pages/Home'
import Help from './pages/Help'
import Login from './pages/Login'
import MyFlights from './pages/MyFlights'
import Profile from './pages/Profile'
import Premium from './pages/Premium'
import PrivacyNotice from './pages/PrivacyNotice'
import SearchPage from './pages/SearchPage'
import Services from './pages/Services'
import Settings from './pages/Settings'
import GuestHome from './pages/GuestHome'
import Register from './pages/Register'
import CarRental from './pages/CarRental'
import Activities from './pages/Activities'

function App() {
  // Lists every page of the app and the URL that opens it
  return (
    <AuthProvider>
      <Routes>
        <Route element={<MobileLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/inscription" element={<Register />} />
          <Route path="/confidentialite" element={<PrivacyNotice />} />
          <Route path="/visiteur" element={<GuestHome />} />
          <Route element={<RequireAuth allowGuest />}>
            <Route path="/recherche-vol" element={<FlightSearchForm />} />
            <Route path="/recherche" element={<SearchPage />} />
            <Route path="/carte" element={<AirportMap />} />
            <Route path="/aide" element={<Help />} />
            <Route path="/services" element={<Services />} />
            <Route path="/voitures" element={<CarRental />} />
            <Route path="/activites" element={<Activities />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route path="/" element={<Home />} />
            <Route path="/vols" element={<MyFlights />} />
            <Route path="/vols/:id" element={<FlightDetail />} />
            <Route path="/bagages" element={<Baggage />} />
            <Route path="/profil" element={<Profile />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/parametres" element={<Settings />} />
          </Route>
        </Route>
        <Route element={<RequireAuth role="admin" />}>
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Routes>
    </AuthProvider>
  )
}

export default App
