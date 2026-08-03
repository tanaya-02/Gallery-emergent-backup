export interface Photo {
  id: string;
  url: string;
  title: string;
  caption: string;
  section: 1 | 2 | 3 | 4;
  /** World position [x, y, z] */
  position: [number, number, number];
  /** Aspect ratio width:height as W/H. e.g. 2:3 portrait = 0.667 */
  aspect: number;
  /** Frame world width in scene units */
  width: number;
  /** Slight rotation Y in radians */
  rotationY?: number;
}
