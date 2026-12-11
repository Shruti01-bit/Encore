import { Link } from 'react-router-dom'
import { EmptyState } from '../components/Feedback'

export default function NotFoundPage() {
  return (
    <EmptyState title="Page not found" action={<Link to="/" className="btn-primary">Back to events</Link>}>
      The page you were looking for does not exist.
    </EmptyState>
  )
}
