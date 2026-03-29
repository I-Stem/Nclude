/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useState } from "react";
import { Accordion } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import dashBoard from "../assets/dashboard.svg";
import docAccess from '../assets/docaccessibility.svg';
import avAccess from '../assets/avaccessibility.svg';
import careerDiscovery from '../assets/careerdiscovery.svg';
import jobList from '../assets/joblist.svg';
import info from '../assets/infoaccess.svg';
import news from '../assets/news.svg';
import library from '../assets/library.svg';
import dashboardActive from '../assets/dashboard-active.svg';
import docAccessActive from '../assets/docaccessibility-active.svg';
import avAccessActive from '../assets/avaccessbility-active.svg';
import careerDiscoveryActive from '../assets/careerdiscovery-active.svg';
import jobListActive from '../assets/joblist-active.svg';
import infoActive from '../assets/infoaccess-active.svg';
import newsActive from '../assets/news-active.svg';
import libraryActive from '../assets/library-active.svg';
import user from "../assets/user.svg";
import useWindowWidth from "../utils/windowWidth";
import logout from '../assets/logout.svg';
import nclude from "../assets/nclude-logo.svg";
import browserAgent from '../assets/link-45deg.svg';
import browserAgentActive from '../assets/link-45deg.svg';


// Define the props interface
interface props {
  activePage: string;
}

function SideBar(props: props) {
  const navigate = useNavigate();
  const [active, setActive] = useState(props.activePage);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const handleLogout = () => {
    if (localStorage.getItem("token")) {
      localStorage.removeItem("token");
      localStorage.removeItem("resume");
      localStorage.removeItem("scope");
      navigate("/login");
    }
  };

  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <>
      {isMobile && !sidebarOpen && (
        <div className="hamburger" onClick={toggleSidebar} aria-label="toggle sidebar menu" tabIndex={0} style={{marginTop: "1.2rem", marginLeft: "3.2rem"}}>
          <img src={nclude} alt="" />
        </div>
      )}
      <nav
        className={`sidebar ${sidebarOpen ? "active" : ""}`}
        role="navigation" aria-label="Main navigation"
      >
        {isMobile && <div className="hamburger" onClick={toggleSidebar} aria-label="toggle sidebar menu" tabIndex={0}>
          &#9776;
        </div>}
        <div className="sidebar-item">
          <Link to="/">
            <span
              className={
                active === "DashBoard" ? "active d-flex justify-center" : ""
              }
            >
              <img src={active === "DashBoard" ?dashboardActive:dashBoard} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Dashboard
            </span>
          </Link>
        </div>
        {sidebarOpen && <div className="sidebar-item">
          <Link to="/profile">
            <span
              className={
                active === "Profile" ? "active d-flex justify-center" : ""
              }
            >
              <img src={user} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Profile
            </span>
          </Link>
        </div>}
        {/* <div className="sidebar-item">
          <Link to="/bookshelf" >
            <span className={active ==='BookShelf'?'active':''}>BookShelf</span>
          </Link>
        </div> */}
        <div className="sidebar-item">
          <Link to="/docaccess">
            <span
              className={
                active === "docAccessibility"
                  ? "active d-flex justify-center"
                  : ""
              }
            >
              <img src={active === "docAccessibility"?docAccessActive:docAccess} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Document Accessibility
            </span>
          </Link>
        </div>
        {/*
        <div className="sidebar-item">
          <Link to="/avaccess">
            <span
              className={
                active === "avAccessibility"
                  ? "active d-flex justify-center"
                  : ""
              }
            >
              <img src={active === "avAccessibility"
                  ?avAccessActive:avAccess} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Audio/Video Accessibility
            </span>
          </Link>
        </div>
        */}
        {/* <div className="sidebar-item">
          <span>
            <Accordion className="sidebar-accordion">
              <Accordion.Item eventKey="0">
                <Accordion.Header as="div" className={active ==='Accessibility'?'active':''}>Accessibility</Accordion.Header>
                <Accordion.Body>
                  <ul>
                    <li>
                      <Link to="/docaccess">Document Accessibility</Link>
                    </li>
                    <li>
                      <Link to="/avaccess">Audio-Video Accessibility</Link>
                    </li>
                  </ul>
                </Accordion.Body>
              </Accordion.Item>
            </Accordion>
          </span>
        </div> */}
        <div className="sidebar-item">
          <Link to="/opportunity">
            <span
              className={
                active === "Opportunity" ? "active d-flex justify-center" : ""
              }
            >
              <img src={active === "Opportunity" ?careerDiscoveryActive:careerDiscovery} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Career Discovery
            </span>
          </Link>
        </div>
        {/* <div className="sidebar-item">
          <Link to="/jobs">
            <span
              className={
                active === "Jobs" ? "active d-flex justify-center" : ""
              }
            >
              <img src={active === "Jobs" ?jobListActive:jobList} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Jobs Listing
            </span>
          </Link>
        </div> */}
        {localStorage.getItem("scope") === "library" && (
          <div className="sidebar-item">
            <Link to="/library">
              <span
                className={
                  active === "Library" ? "active d-flex justify-center" : ""
                }
              >
                <img src={active === "Library" ?libraryActive:library} alt="" style={{height:isMobile?"3rem":"1.5rem"}} />
                Accessible Library
              </span>
            </Link>
          </div>
        )}
        <div className="sidebar-item">
          <Link to="/chatbot">
            <span
              className={
                active === "Chatbot" ? "active d-flex justify-center" : ""
              }
            >
              <img src={active === "Chatbot" ?infoActive:info} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Information Access
            </span>
          </Link>
        </div>
        <div className="sidebar-item">
          <Link to="/news">
            <span
              className={
                active === "News" ? "active d-flex justify-center" : ""
              }
            >
              <img src={active === "News" ?newsActive:news} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              News
            </span>
          </Link>
        </div>
        <div className="sidebar-item">
          <Link to="/browser-agent">
            <span
              className={
                active === "BrowserAgent" ? "active d-flex justify-center" : ""
              }
            >
              <img src={active === "BrowserAgent" ?browserAgentActive:browserAgent} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Browser Agent
            </span>
          </Link>
        </div>
        {isMobile && <div className="sidebar-item">
          <button onClick={handleLogout}>
            <span
              className={
                active === "News" ? "active d-flex justify-center" : ""
              }
            >
              <img src={logout} alt="" style={{ height:isMobile?"3rem":"1.5rem"}} />
              Logout
            </span>
          </button>
        </div>}
      </nav>
      {isMobile && <div className="sidebar-bottom-border"></div>}
    </>
  );
}

export default SideBar;
