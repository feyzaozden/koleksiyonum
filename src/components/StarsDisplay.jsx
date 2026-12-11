import { Rating } from './ui'

export default function StarsDisplay({ rating }) {
  return <Rating value={rating} className="item-stars" />
}
