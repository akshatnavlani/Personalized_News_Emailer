import './Skeleton.css';

/**
 * Skeleton Loading Component
 * Displays placeholder content while data is loading
 */
const Skeleton = ({ type = 'text', width, height, count = 1 }) => {
  const getSkeletonClass = () => {
    switch (type) {
      case 'text':
        return 'skeleton-text';
      case 'title':
        return 'skeleton-title';
      case 'circle':
        return 'skeleton-circle';
      case 'rect':
        return 'skeleton-rect';
      case 'card':
        return 'skeleton-card';
      default:
        return 'skeleton-text';
    }
  };

  const skeletonStyle = {
    width: width || undefined,
    height: height || undefined,
  };

  const skeletons = Array.from({ length: count }, (_, index) => (
    <div key={index} className={`skeleton ${getSkeletonClass()}`} style={skeletonStyle}></div>
  ));

  return <div className="skeleton-container">{skeletons}</div>;
};

// Skeleton.ProfileCard component for profile page loading
Skeleton.ProfileCard = () => (
  <div className="skeleton-profile-card">
    <div className="skeleton-profile-header">
      <Skeleton type="circle" width="80px" height="80px" />
      <div className="skeleton-profile-info">
        <Skeleton type="title" width="150px" />
        <Skeleton type="text" width="200px" />
      </div>
    </div>
    <div className="skeleton-profile-fields">
      <Skeleton type="text" width="100%" count={5} />
    </div>
  </div>
);

// Skeleton.NewsCard component for news feed loading
Skeleton.NewsCard = () => (
  <div className="skeleton-news-card">
    <Skeleton type="rect" width="100%" height="200px" />
    <div className="skeleton-news-content">
      <Skeleton type="title" width="80%" />
      <Skeleton type="text" width="100%" count={3} />
      <div className="skeleton-news-footer">
        <Skeleton type="text" width="100px" />
        <Skeleton type="text" width="80px" />
      </div>
    </div>
  </div>
);

// Skeleton.Form component for forms loading
Skeleton.Form = () => (
  <div className="skeleton-form">
    <Skeleton type="title" width="40%" />
    <Skeleton type="rect" width="100%" height="40px" count={3} />
    <Skeleton type="rect" width="120px" height="44px" />
  </div>
);

export default Skeleton;
