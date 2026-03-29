/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useEffect, useRef, useState } from "react";
import { redirect, useLocation, useNavigate, useParams } from "react-router-dom";
import Header from "../../components/Header";
import OpportunityForm from "../../components/OpportunityForm";
import SideBar from "../../components/Sidebar";
import useWindowWidth from "../../utils/windowWidth";

function ResumeUploadingPage() {
  const navigate = useNavigate();

  const mainRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  let redirect = '';
  const { purpose } = useParams();
  if(purpose === "recommend") {
    redirect = 'jobs';
  } else {
    redirect = 'opportunity/chatbot';
  }

  useEffect(()=>{
    if(localStorage.getItem('token')===null || localStorage.getItem('token')===undefined){
        navigate('/login');
      }
      
  },[])

  useEffect(() => {
    // Set focus on the main content when the route changes
    if (mainRef.current) {
      mainRef.current.focus();
    }
  }, [location]);


  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <div className="containerr">
      {!isMobile && <Header />}
      <div className="page-container">
        <SideBar activePage=""/>
        <div className="doc-container" role="main" tabIndex={-1}>
          <div className="component-container center uploading resume-illustration-div">
          <img src="/resume-parsing-illustration.webp" alt="" className="resume-img"/>
          <h1 className="display-title center" ref={mainRef} tabIndex={-1}>{"Processing Your Uploaded File"}</h1>
          <p>Parsing your resume to extract relevant inormation to assist you better.</p>
            <button className="center upload-button" onClick={()=>navigate(`/${redirect}`)} >Ok, Got it</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeUploadingPage;
