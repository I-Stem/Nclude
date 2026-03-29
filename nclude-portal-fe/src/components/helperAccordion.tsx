import React from "react";
import Accordion from "react-bootstrap/Accordion";
import 'bootstrap/dist/css/bootstrap.min.css';
import './component.css'

const HelperAccordion = (prop: { val: string; })=> {
    return(
      <Accordion className="custom-accordion">
      <Accordion.Item eventKey="0">
        <Accordion.Header className="header">
          Show how this works
        </Accordion.Header>
        {prop.val === 'doc' ? (
          <Accordion.Body className="accordion-body">
            <h2>Input file formats supported</h2>
            <p>PDF under 300 mb.</p>
            <h2>Features</h2>
            <ul>
              <li>Support for heavy math documents.</li>
              <li>
                Handle two-columns, headings, tables, lists, etc. for all documents.
              </li>
              <li>
                You can create and use optional tags during the conversion process which help you to organize your files better. Think of them as folders.
              </li>
            </ul>
            <h2>Output formats</h2>
            <p>HTML, docx, PDF</p>
            <h2>How it works?</h2>
            <p>
              Once the file is converted, you will receive an email with a link to download the file, and the file will also be available on the Nclude.AI portal under the "document accessibility" tab.
            </p>
          </Accordion.Body>
        ) : (
          <Accordion.Body className="accordion-body">
            <div className="instructions">
              <p>Get accurate captions and text extraction from videos.</p>
              <img src="/status-image-vc.svg" alt="Illustration of video captioning and text extraction process" className="instruction-img"/>
              <h2>Service options</h2>
              <p>Captions, text extraction, or both</p>
              <h2>Input formats</h2>
              <p>An audio/video (MP3, MP4, WAV, etc.) under 200MB.</p>
              <h2>Features</h2>
              <ul>
                <li>
                  In the case of captions, you can optionally train a custom model if your audio/video contains domain-specific content (e.g., in the case of specialized courses such as Indian History, Biology, etc.) by uploading relevant content (e.g. textbook). This will produce better captions.
                </li>
                <li>
                  You can create and use optional tags during the conversion process which help you to organize your files better. Think of them as folders.
                </li>
              </ul>
              <h2>Output formats</h2>
              <ul>
                <li>Output format for captions: TXT</li>
              </ul>
              <h2>How it works?</h2>
              <p>
                Once the file is converted, you will receive an email with a link to download the file, and the file will also be available on the Nclude.AI portal under the "audio/video accessibility" tab.
              </p>
            </div>
          </Accordion.Body>
        )}
      </Accordion.Item>
    </Accordion>
    );
}


export default HelperAccordion;