import React, { useEffect, useState } from "react";
import Pagination from "./Pagination";
import { APPLY_FOR_JOB } from "../utils/constants";
import { makeAuthenticatedGet } from "../utils/fetchUtils";
import { Navigate, useNavigate } from "react-router-dom";
import google from "../assets/google.svg";
import govt from '../assets/Emblem_of_India.svg.png';
import briefcase from '../assets/briefcase.png';

import useWindowWidth from "../utils/windowWidth";
import location from "../assets/location.svg"


export const Card = (props: any) => {
  const navigate = useNavigate();

  const [jobDisplay, setJobDisplay] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  function toggleJob(event: any): void {
    setJobDisplay((prev) => !prev);
    props.job.markAsRead = true;
  }

  async function applyForJob() {
    try {
      const url = APPLY_FOR_JOB.replace("{jobId}", props.job._id);
      const response = await makeAuthenticatedGet(url);
      const temp = response;
      console.log("application", temp);
      navigate("/appliedjob");
    } catch (error: any) {
      console.error("Error fetching jobs: ", error);
    }
  }

  useEffect(() => {
    console.log("mark as read changed for job");
  }, [props.job.markAsRead]);

  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <>
      <div
        role="link"
        onClick={toggleJob}
        className="opportunity-card unopened"
        tabIndex={0}
      >
        <div
          className={
            props.job.markAsRead
              ? "d-flex justify-content-between  card-body"
              : "d-flex justify-content-between  card-body unread"
          }
        >
          <div className="d-flex flex-wrap items-start" style={{ gap: "1rem", width: "100%" }}>
            <img
              src={
                props.selectedCategory === 'government_job'
                  ? govt
                  : props.job.logo_url || briefcase
              }
              alt="Company logo"
              className={jobDisplay ? "company-logo small-logo" : "company-logo"}
              style={{ maxWidth: "80px", maxHeight: "80px", objectFit: "contain" }}
            />
            <div className="job-details">
              <h2 className="card-title">
                <span
                  aria-label=""
                  style={{ width: "0px", height: "0px" }}
                ></span>
                <div className="row">
                  <span
                    aria-expanded="false"
                    aria-controls="notification-0"
                    role="button"
                    className="col-lg-6 col-sm-12"
                  >
                    {props.job.company}
                  </span>
                </div>
              </h2>
              <p
                className="card-text col-lg-8 col-sm-12"
                style={{ fontSize: isMobile ? "1.8rem" : "1.2rem", fontWeight: "500" }}
              >
                {props.job.title}
              </p>
              <p className="d-flex" style={{ margin: 0 }}>

                <strong>
                  <img src={location} alt="Location Icon" style={{ width: 20, height: 20, marginRight: 5 }} />
                </strong> {props.job.address}
              </p>
              <div className={!jobDisplay ? "mt-3 collapse" : "mt-3"} id="notification-0">
                <div>
                  <p>
                    <a href={props.job.jobDetailLink} target="_blank" rel="noreferrer">
                      View Details
                    </a>
                  </p>
                  {props.job.job_nature && (
                    <p>
                      <strong>Job nature:</strong> {props.job.job_nature}
                    </p>
                  )}
                  {props.job.work_experience && (
                    <p>
                      <strong>Work Experience:</strong> {props.job.work_experience}
                    </p>
                  )}
                  {props.job.required_education && (
                    <p>
                      <strong>Required Education:</strong> {props.job.required_education}
                    </p>
                  )}
                  {props.job.resposibilites && (
                    <>
                      <h3 id="responsibilities">
                        <strong>Responsibilities:</strong>
                      </h3>
                      <ul>
                        <li>{props.job.resposibilites}</li>
                      </ul>
                    </>
                  )}
                  {props.job.minQualification && (
                    <>
                      <h3 id="requirements">
                        <strong>Minimum Qualification:</strong>
                      </h3>
                      <ul>
                        <li>{props.job.minQualification}</li>
                      </ul>
                    </>
                  )}
                  {props.job.prefQualification && (
                    <>
                      <h3 id="requirements">
                        <strong>Preferred Qualification:</strong>
                      </h3>
                      <ul>
                        <li>{props.job.prefQualification}</li>
                      </ul>
                    </>
                  )}
                  {props.job.aboutJob && (
                    <>
                      <h3 id="about-insurance-samadhan">
                        <strong>About Job</strong>
                      </h3>
                      <ul>
                        <li>{props.job.aboutJob}</li>
                      </ul>
                    </>
                  )}
                  {props.job.pwd_details && (
                    <>
                      <h3 id="pwd-details">
                        <strong>PWD Details</strong>
                      </h3>
                      <ul>
                        <li>{props.job.pwd_details}</li>
                      </ul>
                    </>
                  )}
                  {props.selectedCategory !== "government_job" && (
                    <>
                      <h3 id="how-to-apply">
                        <strong>How to Apply</strong>
                      </h3>
                      <ul>
                        <li>
                          If you are interested and eligible, then please apply by clicking on
                          the below mentioned button.
                        </li>
                      </ul>
                    </>
                  )}
                </div>
                {props.selectedCategory !== "government_job" && (
                  <div className="w-full">
                    <button
                      type="button"
                      className="text-center blue-btn btn btn-block try-doc-access"
                      onClick={applyForJob}
                    >
                      <span className="font-semibold text-lg leading-6 m-auto">
                        Apply to this job
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
          {/* {!props.job.markAsRead && <div className="width-25p">
            <div className="w-full">
              <button
                type="button"
                className={
                  jobDisplay
                    ? "text-center btn btn-block collapse try-doc-access"
                    : "text-center btn btn-block try-doc-access"
                }
                onClick={(e)=> {
                  e.stopPropagation(); // Prevent the click event from bubbling up
                  props.job.markAsRead = true
                  console.log(props.job.markAsRead);
                }}
              >
                <span className="font-semibold text-lg leading-6 m-auto ">
                  {" "}
                  Mark as Read{" "}
                </span>
              </button>
            </div>
          </div>} */}
        </div>
      </div>
    </>
  );
};

const OpportunityList = (props: any) => {
  // const [page, setPage] = useState(1);
  // const [totalPages, setTotalPages] = useState(1);

  // const onPageChange = (newPage: any) => {
  //   if (newPage < 1 || newPage > props.totalPages) return; // Prevent going out of bounds
  //   props.setPage(newPage);
  // };

  return (
    <>
      <div className="card-container" tabIndex={0}>
        {props.jobs &&
          props.jobs.map((job: any, index: any) => {
            return <Card job={job} key={index} selectedCategory={props.selectedCategory} />;
          })}
      </div>
      <div className="pagination-container">
        <Pagination
          pageNumber={props.page}
          totalPages={props.totalPages}
          onPageChange={props.onPageChange}
        />
      </div>
    </>
  );
};

export default OpportunityList;
