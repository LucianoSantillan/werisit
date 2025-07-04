import { CircularProgress as MuiCircularProgress, CircularProgressProps } from '@mui/material';

const CircularProgress: React.FC<CircularProgressProps> = (props) => {
    return <MuiCircularProgress {...props} />;
};

export default CircularProgress;
