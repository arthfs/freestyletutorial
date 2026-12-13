export type Profile = {
  id: string;
  name: string;
  photo: string;
  photourl: string;
  photoname: string;
  bookmarked: string[];
  completed: string[];
  liked: string[];
};

export type TutorialComment = {
  id: string;
  commenter: string;
  date: string;
  comment: string;
  canEdit: boolean;
};
