import React, { useEffect, useState } from "react";
import { makeAuthenticatedGet } from "../utils/fetchUtils";
import { GET_USER_INFO } from "../utils/constants";
import { Link, redirect, useNavigate } from "react-router-dom";
import { IUser } from "../utils/types";
import { Button, Modal } from "react-bootstrap";
import AccessibilityAccordion from "./AccessibilityAccordion";
import nclude from "../assets/nclude-color.svg";
import logout from "../assets/logout.svg";
import person from "../assets/person-circle.svg";

// Define the props interface
interface props {
  activePage?: string;
  curr?: number;
  changeCategory?: (category: string) => any;
  setShelf?:(shelf:any) => any;
  menuRef?: any;
}


const Header = (props: props) => {
  const navigate = useNavigate();
  const [userDetails, setUserDetails] = useState<IUser>();
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [active, setActive] = useState(props.activePage);
  const [currPage,setCurrPage] = useState(props.curr!); //0: new request 1: prev requests  

  useEffect(() => {
    if (
      localStorage.getItem("token") != null ||
      localStorage.getItem("token") != undefined
    ) {
      setIsLoggedIn(true);
    }
  }, []);

  useEffect(() => {
    if (isLoggedIn === true) {
      fetchUserDetails();
    }
  }, [isLoggedIn]);

  const fetchUserDetails = async () => {
    try {
      const resp = await makeAuthenticatedGet(GET_USER_INFO);
      //  console.log(resp);
      if (resp.success) {
        setUserDetails(resp.user);
        localStorage.setItem("userPhoneNumber", resp.user.phoneNumber);
      }
    } catch (error) {}
  };

  const handleLogout = () => {
    if (localStorage.getItem("token")) {
      localStorage.removeItem("token");
      localStorage.removeItem("resume");
      localStorage.removeItem("scope");
      navigate("/login");
    }
  };

  const handleProfileBtn = () => {
    navigate("/profile");
  };

  const handleOrgProfileBtn = () => {
    navigate("/orgProfile");
  };

  const handleHomeBtn = () => {
    navigate("/");
  };

  const User = () => {
    return (
      <>
        {/* <button role='link' onClick={handleProfileBtn}>{userDetails?.userName}</button> */}
        <Link to="/profile" className="user-name">
          {userDetails?.userName}
        </Link>
        <div className="profile-pic">
          <img src={person} alt="" />
        </div>
      </>
    );
  };

  const Admin = () => {
    return <></>;
  };

  const Org = () => {
    return (
      <>
        {/* <button role='link' onClick={handleOrgProfileBtn}>{userDetails?.userName}</button> */}
        <Link to="/orgProfile">{userDetails?.userName}</Link>
      </>
    );
  };

  function toggleAccessibilitySettings(): void {}

  function toggleToFirstOption(): void {
    setCurrPage(0);
  }

  function toggleToSecondOption(): void {
    setCurrPage(1);
  }

  useEffect(()=> {
    if(active === 'doc') {
      if(currPage === 0) {
        navigate('/docaccess/new');
      } else {
        navigate('/docaccess');
      }
    }else if(active === 'av') {
      if(currPage === 0) {
        navigate('/avaccess/new');
      } else {
        navigate('/avaccess');
      }
    }else if(active === 'jobs') {
      if(currPage === 0) {
        props.changeCategory?.('government_job');
      } else {
        props.changeCategory?.('corporate_job');
      }
    } else if(active === 'lib') {
      if(currPage === 0) {
        props.setShelf?.(false);
      }else{
        props.setShelf?.(true);
      }
    }
    
  },[currPage])

  return (
    <header className="flex justify-between text-xl header">
      <nav className="d-flex align-items-center w-[16%]" style={{ paddingLeft:'0.5rem'}}>
        <div className="header-logo-container">
          <div className="logo">
            <img src={nclude} alt="" className="logo" />
          </div>
        </div>
      </nav>
      {(active === 'doc' || active === 'av') && <div className="accessibility-header" id="accessibility-menu" tabIndex={-1}>
        <div tabIndex={0} className={currPage === 0 ? "active-accessibility-header":"" } onClick={()=> toggleToFirstOption()}>{active === 'doc'?'Convert Document':'Convert Audio/Video'}</div>
        <div tabIndex={0} className={currPage === 1 ? "active-accessibility-header":"" } onClick={()=> toggleToSecondOption()}>Previous Requests</div>
      </div>}
      {(active === 'jobs') && <div className="accessibility-header" id="jobs-menu" tabIndex={-1}>
        <div tabIndex={0} className={currPage === 0 ? "active-accessibility-header":"" } onClick={()=> toggleToFirstOption()}>Government Jobs</div>
        <div tabIndex={0} className={currPage === 1 ? "active-accessibility-header":"" } onClick={()=> toggleToSecondOption()}>Corporate Jobs</div>
      </div>}
      {(active === 'lib') && <div className="accessibility-header" id="library-menu" tabIndex={-1}>
        <div tabIndex={0} className={currPage === 0 ? "active-accessibility-header":"" } onClick={()=> toggleToFirstOption()}>Browse All Books</div>
        <div tabIndex={0} className={currPage === 1 ? "active-accessibility-header":"" } onClick={()=> toggleToSecondOption()}>Book Shelf</div>
      </div>}
      <div className="d-flex w-[21.875rem] justify-evenly right-half">
        <div className="accessibility-settings d-flex align-items-center">
          <AccessibilityAccordion />
        </div>
        {/* <button aria-label="Home" role='link' onClick={handleHomeBtn} className='mx-12'>Home</button> */}
        {/* <Link to="/" className="mx-12 align-self-center">
          Home
        </Link> */}
        <button
          aria-label="Logout"
          role="link"
          onClick={handleLogout}
          className="logout"
        >
          <img src={logout} alt="logout" style={{ width: "1.5rem"}}/>
        </button>
        <div className="d-flex justify-evenly items-center pr-6">
          {userDetails?.role === "user" && <User />}
          {userDetails?.role === "admin" && <Admin />}
          {userDetails?.role === "org" && <Org />}
        </div>
      </div>
    </header>
  );
};

export default Header;
