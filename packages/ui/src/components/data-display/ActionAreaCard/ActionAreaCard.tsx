import ImageIcon from '@mui/icons-material/Image';
import { Card, CardActionArea, CardContent, CardMedia, Box } from '@mui/material';
import React from 'react';

// import DeleteImageButton from '../DeleteButton/DeleteButton';

interface ActionAreaCardProps {
  onDelete: () => void;
  onClick: () => void;
  src: string;
  renderCardContent: () => React.ReactNode;
}

const ActionAreaCard: React.FC<ActionAreaCardProps> = ({ onDelete, onClick, src, renderCardContent }) => {
  return (
    <Box sx={{ position: 'relative', width: '250px' }}>
      {/* <DeleteImageButton aria-label={`delete item`} onClick={onDelete} /> */}
      <Card onClick={onClick}>
        <CardActionArea>
          {src ? (
            <CardMedia
              component="img"
              height="140"
              image={src}
            />
          ) : (
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '140px',
                backgroundColor: 'grey.200', // Light grey background
              }}
            >
              <ImageIcon sx={{ fontSize: 48, color: "text.primary" }} /> {/* Grey color for the icon */}
            </Box>
          )}
          <CardContent>
            {renderCardContent()}
          </CardContent>
        </CardActionArea>
      </Card>
    </Box>
  );
};

export default ActionAreaCard;