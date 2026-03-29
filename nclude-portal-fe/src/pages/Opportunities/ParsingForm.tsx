/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import OpportunityForm from "../../components/OpportunityForm";
import SideBar from "../../components/Sidebar";
import useWindowWidth from "../../utils/windowWidth";

function ParsingForm() {
  const navigate = useNavigate();

  const mainRef = useRef<HTMLInputElement>(null);
  const location = useLocation();


  useEffect(()=>{
    if(localStorage.getItem('token')===null || localStorage.getItem('token')===undefined){
        navigate('/login');
      }
      if(localStorage.getItem("resume") === 'true') {
        navigate('/opportunity/chatbot');
      }
    document.title = 'Career Discovery - Nclude Portal'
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
        <SideBar activePage="Opportunity"/>
        <div className="doc-container" role="main" tabIndex={-1}>
          <h1 className="display-title" ref={mainRef} tabIndex={-1}>{"Career discovery"}</h1>
          <p className="accessibility-helper">Thanks for your interest in career insights based on lived experiences of people with disabilities. It will be helpful if we can start with your resume if you have one readily available. That way, I can already learn a lot about you.</p>
          <div className="component-container form-container">
            <OpportunityForm />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ParsingForm;
