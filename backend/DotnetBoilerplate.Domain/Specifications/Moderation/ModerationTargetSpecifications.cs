using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Moderation
{
    // ---------- Rooms ----------

    public class ModerationRoomStatusSpecification : Specification<Room>
    {
        private readonly RoomStatusEnum _status;

        public ModerationRoomStatusSpecification(RoomStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Status == _status;
        }
    }

    /// <summary>Rooms that passed moderation (neither PENDING nor rejected/MAINTENANCE).</summary>
    public class ModerationRoomApprovedSpecification : Specification<Room>
    {
        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => room.Status != RoomStatusEnum.PENDING && room.Status != RoomStatusEnum.MAINTENANCE;
        }
    }

    public class ModerationRoomIdsSpecification : Specification<Room>
    {
        private readonly List<Guid> _ids;

        public ModerationRoomIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<Room, bool>> ToExpression()
        {
            return room => _ids.Contains(room.Id);
        }
    }

    // ---------- Rentals ----------

    public class ModerationRentalIdsSpecification : Specification<Rental>
    {
        private readonly List<Guid> _ids;

        public ModerationRentalIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => _ids.Contains(rental.Id);
        }
    }

    public class ModerationRentalByOwnerSpecification : Specification<Rental>
    {
        private readonly Guid _ownerId;

        public ModerationRentalByOwnerSpecification(Guid ownerId)
        {
            _ownerId = ownerId;
        }

        public override Expression<Func<Rental, bool>> ToExpression()
        {
            return rental => rental.OwnerId == _ownerId;
        }
    }

    // ---------- Users ----------

    public class ModerationUserIdsSpecification : Specification<User>
    {
        private readonly List<Guid> _ids;

        public ModerationUserIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<User, bool>> ToExpression()
        {
            return user => _ids.Contains(user.Id);
        }
    }

    public class UserWarningByUsersSpecification : Specification<UserWarning>
    {
        private readonly List<Guid> _userIds;

        public UserWarningByUsersSpecification(IEnumerable<Guid> userIds)
        {
            _userIds = userIds.Distinct().ToList();
        }

        public override Expression<Func<UserWarning, bool>> ToExpression()
        {
            return warning => _userIds.Contains(warning.UserId);
        }
    }

    // ---------- Feedbacks (reviews) ----------

    public class ModerationFeedbackStatusSpecification : Specification<Feedback>
    {
        private readonly ReviewStatusEnum _status;

        public ModerationFeedbackStatusSpecification(ReviewStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.Status == _status;
        }
    }

    public class ModerationFeedbackCreatedFromSpecification : Specification<Feedback>
    {
        private readonly DateTime _from;

        public ModerationFeedbackCreatedFromSpecification(DateTime from)
        {
            _from = from;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.CreatedAt >= _from;
        }
    }

    public class ModerationFeedbackCreatedBeforeSpecification : Specification<Feedback>
    {
        private readonly DateTime _before;

        public ModerationFeedbackCreatedBeforeSpecification(DateTime before)
        {
            _before = before;
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => feedback.CreatedAt < _before;
        }
    }

    public class ModerationFeedbackIdsSpecification : Specification<Feedback>
    {
        private readonly List<Guid> _ids;

        public ModerationFeedbackIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<Feedback, bool>> ToExpression()
        {
            return feedback => _ids.Contains(feedback.Id);
        }
    }

    // ---------- Bookings (rental periods / preorders) ----------

    public class ModerationRentalPeriodIdsSpecification : Specification<RoomRentalPeriod>
    {
        private readonly List<Guid> _ids;

        public ModerationRentalPeriodIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<RoomRentalPeriod, bool>> ToExpression()
        {
            return period => _ids.Contains(period.Id);
        }
    }

    public class ModerationPreorderIdsSpecification : Specification<Preorder>
    {
        private readonly List<Guid> _ids;

        public ModerationPreorderIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return preorder => _ids.Contains(preorder.Id);
        }
    }
}
