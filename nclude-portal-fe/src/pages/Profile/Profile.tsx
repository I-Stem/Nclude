import React, { useState, useEffect, useRef } from "react";
import Header from "../../components/Header";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { makeAuthenticatedGet } from "../../utils/fetchUtils";
import { GET_ACCOUNT_INFO, GET_USER_INFO } from "../../utils/constants";
import { IAccount, ISavedBook, IUser } from "../../utils/types";
import SideBar from "../../components/Sidebar";
import useWindowWidth from "../../utils/windowWidth";
import user from "../../assets/user.svg";
import linkedIn from "../../assets/linkedIn.svg";
import twitter from "../../assets/twitter.svg";
import link from "../../assets/link-45deg.svg";
import edit from "../../assets/edit.svg";

const Profile = () => {
  const navigate = useNavigate();
  const [savedBooks, setSavedBooks] = useState<ISavedBook[]>([]);
  const [message, setMessage] = useState("");
  const [userDetails, setUserDetails] = useState<IUser | null>(null);
  const [accountDetails, setAccountDetails] = useState<IAccount | null>(null);

  const socialImg: any[] = [linkedIn, twitter, link];

  const mainRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (
      localStorage.getItem("token") === null ||
      localStorage.getItem("token") === undefined
    ) {
      navigate("/login");
    }
    document.title = "Profile - Nclude Portal";
    fetchUserDetails();
    fetchAccountInfo();
  }, []);

  useEffect(() => {
    // Set focus on the main content when the route changes
    if (mainRef.current) {
      mainRef.current.focus();
    }
  }, [location]);

  const fetchUserDetails = async () => {
    try {
      const resp = await makeAuthenticatedGet(GET_USER_INFO);
      console.log(resp);
      // resp.user.social = ["ab", "ac", "ad"];
      // resp.user.resume = ["https://ccpd.nic.in/list-of-states-uts-commissioners/#"];
      if (resp.success) {
        setUserDetails(resp.user);
        // console.log(userDetails);
      }
    } catch (error) {}
  };
  const fetchAccountInfo = async () => {
    try {
      const resp = await makeAuthenticatedGet(GET_ACCOUNT_INFO);
      console.log(resp);
      if (resp.success) {
        setAccountDetails(resp.data);
        // console.log(userDetails);
      }
    } catch (error) {}
  };

  const handleViewBtn = async (bookUrl: string) => {
    try {
      window.open(bookUrl, "_blank");
    } catch (error) {}
  };

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  function handleLinkEmail(): void {
    navigate("/link");
  }

  function userEdit(): void {
    navigate('/edit-profile');
  }

  function accountEdit(): void {
    navigate('/edit-account');
  }

  return (
    <div className="">
      {!isMobile && <Header />}
      <div className="page-container">
        <SideBar activePage="Profile" />
        <div
          className="doc-container px-0 py-0"
          role="main"
          tabIndex={-1}
          style={{ position: "relative" }}
        >
          <div className="px-10 pb-12 pt-12 profile-header">
            <h1 className="display-6" ref={mainRef} tabIndex={-1}>
              {"Profile"}
            </h1>
          </div>
          <div className="user-header" tabIndex={0}>
            <img src={user} alt="" />
            <div>
              <h2 className="text-2xl">{userDetails?.userName}</h2>
              <p
                className="text-l"
                style={{ color: "rgba(120, 116, 134, 1)", margin: 0 }}
              >
                {userDetails?.email}
              </p>
            </div>
            <div style={{ marginLeft: "auto" }}>
              <p
                className="text-l"
                style={{ color: "rgba(120, 116, 134, 1)", margin: 0 }}
              >
                {userDetails?.phoneNumber}
              </p>
            </div>
          </div>
          <div className="user-profile-container">
            <div className="left" tabIndex={0}>
              <img
                src={edit}
                alt=""
                className="edit-icon"
                onClick={() => userEdit()}
                role="button"
                aria-label="edit user profile"
              />
              <h3>Profile Information</h3>
              <p>{userDetails?.profileInfo}</p>
              <p>
                <span>Full Name: </span>
                {userDetails?.userName}
              </p>
              <p>
                <span>Mobile: </span>
                {userDetails?.phoneNumber}
              </p>
              <p>
                <span>Email: </span>
                {userDetails?.email}
              </p>
              <p>
                <span>Resume: </span>
                {userDetails?.resume && <a
                  href={userDetails?.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: "rgba(120, 116, 134, 1)", textDecoration: "none" }}
                >
                  {'resume.pdf'}
                </a>}
              </p>
              <p className="d-flex">
                <span>Social Media: </span>
                <div
                  style={{
                    display: "flex",
                    gap: "0.5rem",
                    width: "fit-content",
                    marginLeft: "1rem",
                  }}
                >
                  {userDetails?.social?.map((url, index) => {
                    return (
                      <a href={url}>
                        <img
                          src={socialImg[index]}
                          alt=""
                          style={{ height: "0.875rem", width: "0.875rem" }}
                          aria-label={"url :" + url }
                        />
                      </a>
                    );
                  })}
                </div>
              </p>
            </div>
            <div className="right" tabIndex={0}>
              <img
                src={edit}
                alt=""
                className="edit-icon"
                onClick={() => accountEdit()}
                role="button"
                aria-label="edit user account"
              />
              <h3>Account Information</h3>
              {/* <p>
                Hi, I’m Alec Thompson, Decisions: If you can’t decide, the
                answer is no. If two equally difficult paths, choose the one
                more painful in the short term (pain avoidance is creating an
                illusion of equality).
              </p> */}
              <p>
                <span>Employment Status: </span>
                {accountDetails?.employmentStatus}
              </p>
              <p>
                <span>Job Search Status: </span>
                {accountDetails?.jobSearchStatus}
              </p>
              <p>
                <span>Disability: </span>
                {accountDetails?.disability}
              </p>
              <p>
                <span>Preferred Industry: </span>
                {accountDetails?.preferredIndustry}
              </p>
              <p>
                <span>Preferred Role: </span>
                {accountDetails?.preferredRole}
              </p>
              <div className="bottom-border"></div>
              <a className="anchor" tabIndex={0} href='/reset-password'>Reset Password</a>
              {!userDetails?.email && <a className="anchor" href='/link/email'  tabIndex={0}>
                Link Email
              </a>}
              {!userDetails?.phoneNumber && <a className="anchor" href='/link/phone'  tabIndex={0}>
                Link PhoneNumber
              </a>}
            </div>
            {/* <div className="flex profile-name">
              <h2 className="text-3xl">{userDetails?.userName}</h2>
            </div>
            <div className="profile-details">
              <div className="flex ">
                <p className="text-xl px-4">Email: </p>
                <p className="text-xl">{userDetails?.email}</p>
              </div>
              <div className="flex ">
                <p className="text-xl px-4">Role: </p>
                <p className="text-xl">
                  {userDetails?.isOrg ? "Orgid" : "Individual"}
                </p>
              </div>
              <div className="flex ">
                <p className="text-xl px-4">Phone: </p>
                <p className="text-xl">{userDetails?.phoneNumber}</p>
              </div>
            </div> */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
