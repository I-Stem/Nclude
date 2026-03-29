import React, { useState, useEffect, useRef } from "react";
import Header from "../../components/Header";
import { useLocation, useNavigate, useParams } from "react-router-dom";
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
import EditProfileForm from "../../components/ProfileEditForm";
import back from '../../assets/back.svg';
import ResetPasswordForm from "../../components/ResetPasswordForm";
import LinkEmailForm from "../../components/LinkEmailForm";

const LinkEmail = () => {
  const navigate = useNavigate();
  const { toLink } = useParams();
  const [savedBooks, setSavedBooks] = useState<ISavedBook[]>([]);
  const [message, setMessage] = useState("");
  const [userDetails, setUserDetails] = useState<IUser | null>(null);
  const [accountDetails, setAccountDetails] = useState<IAccount | null>(null);

  const mainRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  useEffect(() => {
    if (
      localStorage.getItem("token") === null ||
      localStorage.getItem("token") === undefined
    ) {
      navigate("/login");
    }
    document.title = "Link Email - Nclude Portal";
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
        setAccountDetails(resp.accountInfo);
        // console.log(userDetails);
      }
    } catch (error) {}
  };

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <div className="">
      {!isMobile && <Header />}
      <div className="page-container">
        <SideBar activePage="Profile" />
        <div
          className="doc-container"
          role="main"
          tabIndex={-1}
          style={{ position: "relative" }}
        >
            <div
                style={{
                  color: "#5030E5",
                  cursor: "pointer",
                  fontSize: isMobile?"2.5rem":"1rem",
                  gap: "0.2rem",
                  marginBottom:isMobile?"2rem":"1rem"
                }}
                role="button"
                className="d-flex single-article back-button"
                onClick={()=> navigate(-1)}
              >
                <img src={back} alt="" style={{ width: isMobile?"3rem":"2rem" }}/>
                Back
              </div>
          <h1 className="display-title" ref={mainRef} tabIndex={-1}>{`Link ${toLink}`}</h1>
          {/* <HelperAccordion val='doc' /> */}
          <div className="component-container form-container upload-form-container">
            <LinkEmailForm toLink={toLink}/>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LinkEmail;
