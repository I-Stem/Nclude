/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useEffect, useRef, useState } from "react";
import { redirect, useNavigate } from "react-router-dom";
import Header from "../../components/Header";
import OpportunityForm from "../../components/OpportunityForm";
import SideBar from "../../components/Sidebar";
import useWindowWidth from "../../utils/windowWidth";

function Acknowledgement() {
  const navigate = useNavigate();

  useEffect(()=>{
    if(localStorage.getItem('token')===null || localStorage.getItem('token')===undefined){
        navigate('/login');
      }
      
  },[])

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <div className="px-12 containerr">
      {!isMobile && <Header />}
      <div className="page-container">
        <SideBar activePage="avAccessibility"/>
        <div className="doc-container" role="main">
          <h1 className="display-title center">{"Processing Your Uploaded File"}</h1>
          <div className="component-container center uploading">
          <img src="/status-image-vc.svg" alt="" className="instruction-img"/>
            <button className="center upload-button" onClick={()=>navigate('/avaccess')}>Ok, Got it</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Acknowledgement;
