import React from 'react';

export const ERROR_MESSAGE_DATA_TEST_ID = "ErrorMessage";

const ErrorMessage = ({ onRetry }: { onRetry: () => void }) => {

    return (
        <div data-testid={ERROR_MESSAGE_DATA_TEST_ID} style={{ width: "400px", maxWidth: "100%", margin: "auto", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            {/* <Alert severity="error">
                <div style={{ display: "flex" }}>{"Un error has occurred!"} <SentimentVeryDissatisfiedIcon sx={{ fontSize: "17px" }} />
                </div>
                <div style={{ fontWeight: 500, marginTop: "10px", cursor: "pointer" }} onClick={onRetry}>Click here to retry</div>
            </Alert> */}
        </div>
    );
};

export default ErrorMessage;