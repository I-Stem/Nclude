import React, { useState } from "react";
import Pagination from "./Pagination";
import useWindowWidth from "../utils/windowWidth";
import { useNavigate } from "react-router-dom";


export const Card = (props: any) => {
  const navigate = useNavigate();

  const formatDate = (dateString: any) => {
    const date = new Date(dateString);
    const formattedDate = date.toLocaleString("en-US", {
      day: "2-digit", // Numeric, 2-digit day
      month: "short", // Short month name
      hour: "2-digit", // 2-digit hour
      minute: "2-digit", // 2-digit minutes
      hour12: true, // Use 12-hour time format
    });
    return formattedDate;
  };

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <>
      <article style={{ width: isMobile?"100%":"48%" }}
      tabIndex={0}
      >
        <div
          // onClick={onToggle} // Use the toggle function passed from parent
          className="opportunity-card news-article doc-card"
        >
          <div
            className={"d-flex justify-content-between flex-wrap"}
            style={{ width:'100%'}}
          >
            <div
              className="d-flex flex-wrap items-center"
              style={{ width: "60%" }}
            >
              <div
                style={{ width: "100%", height: "100%",gap:"1.2rem",flexGrow:"1",minHeight:'100%' }}
                className="d-flex flex-wrap flex-col"
              >
                <h3 className="card-title news-title doc-name">
                      {props.item.fileName}
                </h3>
                <p style={{ fontSize: "2rem",margin:"0" }}>
                  <span>TAG</span>{props.item.tag}
                </p>
                {!props.sourceSelected && (
                  <p
                    className="card-text"
                    style={{ fontSize: "1.5rem", fontWeight: "500" }}
                  >
                    <span>UPLOAD DATE</span>{formatDate(props.item.createdAt)}
                  </p>
                )}
              </div>
            </div>
            <div className="d-flex flex-wrap" style={{ width:"40%"}}>
                <div className="d-flex justify-end items-center" style={{ width: "100%"}}>
                    <div
                      className={props.item.isDownloadable ? "completed" : "pending"}
                    >
                      {props.item.isDownloadable ? "Success" : "In Progress"}
                    </div>
                  </div>
                  <div className="d-flex justify-end items-end" style={{ width: "100%"}}>
                  {props.item.isDownloadable && (
                    <a
                      role="button"
                      href={props.item.url}
                      download={props.item.isDownloadable ? props.item.fileName : undefined}
                    >
                      {props.item.isDownloadable ? (
                        <img
                          role="button"
                          src="/download.svg"
                          alt={`download ${props.item.fileName}`}
                          aria-label={`download ${props.item.fileName}`}
                        />
                      ) : (
                        ""
                      )}
                    </a>
                  )}
                  </div>
          </div>
          </div>
        </div>
      </article>
    </>
  );
};


const DocList = (props: any) => {
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const onPageChange = (newPage: any) => {
    if (newPage < 1 || newPage > totalPages) return; // Prevent going out of bounds
    setPage(newPage);
  };
  //     let docList:any[] = [{
  //      name : "Linked Premium",
  //      tag: "t1",
  //      status: "Completed",
  //      src: "not found",
  //      convert: "some link",
  //      actions: "popy",
  //      uploadDate: "Jun 7, 2024, 7:47:02 PM"
  //     },
  //     {
  //         name : "Linked Premiefsefasdadaswdafaefeafesf",
  //         tag: "",
  //         status: "Completed",
  //         src: "not found",
  //         convert: "some link",
  //         actions: "ffb",
  //         uploadDate: "Jun 7, 2024, 7:47:02 PM"
  //        }
  // ];
  let docList: any[] = props.docList;

  const formatDate = (dateString: any) => {
    const date = new Date(dateString);
    const formattedDate = date.toLocaleString("en-US", {
      day: "2-digit", // Numeric, 2-digit day
      month: "short", // Short month name
      hour: "2-digit", // 2-digit hour
      minute: "2-digit", // 2-digit minutes
      hour12: true, // Use 12-hour time format
    });
    return formattedDate;
  };


  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;
  
  return (
    <section aria-labelledby="doc-list-section" className="doc-list-section">
      <h2 id="doc-list-section" className="sr-only">Document List</h2>
      {!isMobile && <table className="doc-list" style={{ tableLayout: "fixed" }} id="doc-list-section" tabIndex={0}>
        <colgroup>
          <col style={{ width: "25%", minWidth: "25%" }} />
          <col style={{ width: "20%", minWidth: "20%" }} />
          <col style={{ width: "15%", minWidth: "25%" }} />
          <col style={{ width: "25%", minWidth: "15%" }} />
          <col style={{ width: "15%", minWidth: "15%" }} />
        </colgroup>
        <thead className="list-head">
          <tr className="list-head-row">
            <th scope="col">DOCUMENT NAME</th>
            <th scope="col">TAG</th>
            <th scope="col">UPLOAD DATE</th>
            <th scope="col">
              <div className="d-flex justify-center h-[100%]">
                CURRENT STATUS
              </div>
            </th>
            <th scope="col">
              <div className="d-flex justify-center h-[100%]">ACTION</div>
            </th>
          </tr>
        </thead>
        <tbody className="table-body">
          {docList.map((item: any, index: any) => {
            return (
              <tr className="list-row" key={index} tabIndex={0}>
                <td className="doc-name">{item.fileName}</td>
                <td>{item.tag}</td>
                <td>{item.createdAt ? formatDate(item.createdAt) : "--"}</td>
                <td>
                  <div className="d-flex justify-center items-center">
                    <div
                      className={item.isDownloadable ? "completed" : "pending"}
                    >
                      {item.isDownloadable ? "Success" : "In Progress"}
                    </div>
                  </div>
                </td>
                <td>
                  {item.isDownloadable && (
                    <a
                      role="button"
                      href={item.url}
                      download={item.isDownloadable ? item.fileName : undefined}
                    >
                      {item.isDownloadable ? (
                        <img
                          role="button"
                          src="/download.svg"
                          alt={`download ${item.fileName}`}
                          aria-label={`download ${item.fileName}`}
                        />
                      ) : (
                        ""
                      )}
                    </a>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>}
      {isMobile &&
                docList.map((item: any, index: any) => {
                  //Processing the article body to remove "Also read" lines
                  return (
                    <Card
                      item={item}
                      key={index}
                    />
                  );
                })}
      <nav className="pagination-container" aria-label="Pagination navigation">
        {/* <div className="pagination">
       
        <a >previous</a>
        <a  className="middle" aria-current="page">1</a>
        <a>next</a>
    </div> */}
        <Pagination
          pageNumber={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </nav>
    </section>
  );
};

export default DocList;
